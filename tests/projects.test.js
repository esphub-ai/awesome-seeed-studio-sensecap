import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import http from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { planBuilds, shardTargets } from "../scripts/plan.mjs";
import {
  parseAppImageHeader,
  publishReleaseDir,
  registerMissingProjects,
  syncProjectMetadata,
  validateReleaseBuild,
} from "../scripts/publish.mjs";
import { detectImageContentType, loadPartitionsConfig, mutableTailSize, supportedBoards, validateRepo } from "../scripts/validate.mjs";

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

function makeFakeAppBin({
  chipId = 9,
  version = "1.0.0",
  projectName = "indicator-basis",
  idfVersion = "v5.5.4",
  elfShaHex = "ab".repeat(32),
  extraBytes = 64,
} = {}) {
  const buf = Buffer.alloc(288 + extraBytes, 0);
  buf[0] = 0xe9;
  buf.writeUInt16LE(chipId, 12);
  buf.writeUInt32LE(0xabcd5432, 32);
  buf.write(version, 48, 32, "ascii");
  buf.write(projectName, 80, 32, "ascii");
  buf.write(idfVersion, 144, 32, "ascii");
  Buffer.from(elfShaHex, "hex").copy(buf, 176);
  buf.fill(0x42, 288);
  return buf;
}

function makeFakeWebp(payload = "demo") {
  const body = Buffer.from(payload, "utf8");
  const buf = Buffer.alloc(12 + body.length);
  buf.write("RIFF", 0, "ascii");
  buf.writeUInt32LE(4 + body.length, 4);
  buf.write("WEBP", 8, "ascii");
  body.copy(buf, 12);
  return buf;
}

test("repository passes full manifest and entrypoint validation", async () => {
  const { sdk, projects } = await validateRepo();
  assert.match(sdk.tag, /^v\d+\.\d+\.\d+/);
  const expectedSlugs = [
    "indicator-basis",
    "indicator-lorahub",
    "knob-rgb",
    "watcher-factory-demo",
    "watcher-qrcode-reader",
    "watcher-speech-recognize",
    "xiaozhi",
  ];
  assert.equal(projects.length, expectedSlugs.length);
  const slugs = projects.map((p) => p.slug);
  for (const expected of expectedSlugs) {
    assert.ok(slugs.includes(expected), `missing expected project ${expected}`);
  }
  let totalTargets = 0;
  for (const p of projects) {
    assert.ok(p.boards.length >= 1);
    for (const b of p.boards) {
      assert.ok(supportedBoards.has(b), `unexpected board ${b}`);
      totalTargets++;
    }
    assert.equal(p.repo_path, `projects/${p.slug}`);
  }
  assert.equal(totalTargets, 10);
});

test("custom layout fits exactly on the 32 MiB board and rejects overflow and smaller boards", async () => {
  const work = await mkdtemp(join(tmpdir(), "sensecap-layout-"));
  const watcher = "seeed-studio/sensecap-watcher-w1-a";
  const indicator = "seeed-studio/sensecap-indicator-d1";
  const appSlotSize = 0x800000;
  const tailSize = 0x2000000 - 0x220000;
  assert.equal(mutableTailSize(watcher), tailSize);
  const part = { label: "storage", type: "data", subtype: "spiffs", size: tailSize - appSlotSize, image: true };
  const writeLayout = (partition) => writeFile(
    join(work, "partitions.json"),
    JSON.stringify({ app_slot_size: appSlotSize, partitions: [partition] }),
  );
  try {
    await writeLayout(part);
    const layout = await loadPartitionsConfig("demo", work, [watcher]);
    assert.deepEqual(layout.partitions, [{ ...part, type: 1, subtype: 0x82 }]);
    await assert.rejects(loadPartitionsConfig("demo", work, [watcher, indicator]), /invalid app_slot_size/);

    await writeLayout({ ...part, size: part.size + 4096 });
    await assert.rejects(loadPartitionsConfig("demo", work, [watcher]), /exceeds the board mutable tail/);
    await writeLayout({ ...part, label: "launcher_a" });
    await assert.rejects(loadPartitionsConfig("demo", work, [watcher]), /reserved partition label/);
  } finally {
    await rm(work, { recursive: true, force: true });
  }
});

test("detectImageContentType checks magic headers and extensions", () => {
  assert.equal(detectImageContentType(makeFakeWebp(), "cover.webp"), "image/webp");
  assert.equal(detectImageContentType(makeFakeWebp(), "cover.png"), null);
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  assert.equal(detectImageContentType(png, "shot.png"), "image/png");
  const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]);
  assert.equal(detectImageContentType(jpg, "shot.jpg"), "image/jpeg");
});

test("planBuilds handles initial push, code edits, metadata-only edits, shared inputs, board filter, and tags", async () => {
  const { projects } = await validateRepo();
  const all = projects.map((p) => ({ slug: p.slug, boards: p.boards, sync_metadata: p.sync_metadata }));
  const sha = "a".repeat(40);
  const sample = all.find((p) => p.slug === "indicator-basis");
  assert.ok(sample);

  const initial = planBuilds({ allProjects: all, changedFiles: null, sha });
  assert.equal(initial.version, "a".repeat(12));
  assert.equal(initial.buildProjects.length, all.length);
  assert.equal(initial.buildTargets.length, 10);
  assert.equal(initial.publish, true);

  const singleEdit = planBuilds({
    allProjects: all,
    changedFiles: [`projects/${sample.slug}/main.c`],
    eventName: "pull_request",
    sha,
  });
  assert.deepEqual(singleEdit.buildProjects, [sample.slug]);
  assert.deepEqual(singleEdit.metadataProjects, [sample.slug]);
  assert.equal(singleEdit.buildTargets.length, sample.boards.length);
  assert.equal(singleEdit.publish, false);

  const metaOnly = planBuilds({
    allProjects: all,
    changedFiles: [`projects/${sample.slug}/project.json`],
    eventName: "push",
    refName: "main",
    sha,
  });
  assert.deepEqual(metaOnly.buildProjects, []);
  assert.deepEqual(metaOnly.buildTargets, []);
  assert.deepEqual(metaOnly.metadataProjects, [sample.slug]);
  assert.deepEqual(metaOnly.shards, []);
  assert.equal(metaOnly.publish, true);

  const sharedEdit = planBuilds({
    allProjects: all,
    changedFiles: ["common/app/sdkconfig.defaults"],
    eventName: "pull_request",
    sha,
  });
  assert.equal(sharedEdit.buildTargets.length, 10);

  const boardFiltered = planBuilds({
    allProjects: all,
    eventName: "workflow_dispatch",
    manualBoard: "seeed-studio/sensecap-watcher-w1-a",
    sha,
  });
  assert.ok(boardFiltered.buildTargets.length >= 1);
  for (const t of boardFiltered.buildTargets) {
    assert.ok(t.endsWith(`:${"seeed-studio/sensecap-watcher-w1-a"}`));
  }

  const tagged = planBuilds({
    allProjects: all,
    changedFiles: ["README.md"],
    eventName: "push",
    refType: "tag",
    refName: "v1.2.3",
    sha,
  });
  assert.equal(tagged.version, "1.2.3");
  assert.equal(tagged.buildTargets.length, 10);
  assert.equal(tagged.publish, true);
});

test("shardTargets isolates factory-demo and groups by board", () => {
  assert.deepEqual(
    shardTargets(["b:vendor/board-2", "factory-demo:vendor/board-1", "a:vendor/board-1"]),
    [
      { shard: 1, targets: ["factory-demo:vendor/board-1"] },
      { shard: 2, targets: ["a:vendor/board-1", "b:vendor/board-2"] },
    ],
  );
  const many = shardTargets([
    "a:v/b1", "b:v/b1", "c:v/b1", "d:v/b2", "e:v/b2", "f:v/b2", "g:v/b2",
  ]);
  assert.equal(many.length, 2);
  assert.equal(many[0].targets.length + many[1].targets.length, 7);
});

test("parseAppImageHeader and validateReleaseBuild verify binary integrity", () => {
  const elfSha = "cd".repeat(32);
  const appBytes = makeFakeAppBin({ chipId: 9, elfShaHex: elfSha, idfVersion: "v5.5.4" });
  const header = parseAppImageHeader(appBytes);
  assert.equal(header.chipId, 9);
  assert.equal(header.idfVersion, "5.5.4");
  assert.equal(header.elfSha256, elfSha);

  const descriptor = {
    project_id: randomUUID(),
    board_id: "seeed-studio/sensecap-indicator-d1",
    soc: "esp32s3",
    version: "abcdef123456",
    sdk_version: "8.2.0",
    idf_version: "5.5.4",
    source_revision: "e".repeat(40),
    app: {
      file: "app.bin",
      size: appBytes.length,
      sha256: sha256(appBytes),
      elf_sha256: elfSha,
    },
  };
  const validated = validateReleaseBuild(descriptor, appBytes);
  assert.equal(validated.app.elf_sha256, elfSha);

  const wrongChip = makeFakeAppBin({ chipId: 13 });
  assert.throws(
    () =>
      validateReleaseBuild(
        { ...descriptor, app: { file: "app.bin", size: wrongChip.length, sha256: sha256(wrongChip) } },
        wrongChip,
      ),
    /chip_id/,
  );
});

test("syncProjectMetadata and publishReleaseDir exercise EspHub /v1 publish flow", async () => {
  const work = await mkdtemp(join(tmpdir(), "esphub-test-"));
  const projectId = randomUUID();
  const staged = new Map();
  const existingImageBytes = makeFakeWebp("existing-cover");
  const existingImageSha = sha256(existingImageBytes);
  const newImageBytes = makeFakeWebp("new-screenshot");
  const newImageSha = sha256(newImageBytes);

  const server = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const bodyBuf = Buffer.concat(chunks);
    const url = new URL(req.url, "http://127.0.0.1");

    if (req.method === "PUT" && url.pathname.startsWith("/r2/")) {
      const id = url.pathname.slice("/r2/".length);
      staged.set(id, {
        bytes: bodyBuf,
        contentType: req.headers["content-type"],
      });
      res.statusCode = 200;
      res.end();
      return;
    }

    assert.equal(req.headers.authorization, "Bearer ak_test_personal_key");
    res.setHeader("Content-Type", "application/json");

    if (req.method === "POST" && url.pathname === "/v1/uploads") {
      const parsed = JSON.parse(bodyBuf.toString("utf8"));
      const uploads = parsed.files.map((f) => {
        const id = randomUUID();
        return {
          id,
          method: "PUT",
          url: `http://127.0.0.1:${server.address().port}/r2/${id}`,
          headers: { "Content-Type": f.content_type, "Content-Length": String(f.size) },
          expires_at: new Date(Date.now() + 900_000).toISOString(),
        };
      });
      res.statusCode = 201;
      res.end(JSON.stringify({ uploads }));
      return;
    }

    if (req.method === "GET" && url.pathname === `/v1/projects/${projectId}`) {
      res.end(
        JSON.stringify({
          id: projectId,
          images: [{ sha256: existingImageSha, content_type: "image/webp", size: existingImageBytes.length }],
        }),
      );
      return;
    }

    if (req.method === "PUT" && url.pathname === `/v1/projects/${projectId}`) {
      const parsed = JSON.parse(bodyBuf.toString("utf8"));
      assert.equal(parsed.images.length, 2);
      assert.equal(parsed.images[0].sha256, existingImageSha);
      assert.equal(parsed.images[0].upload_id, undefined);
      assert.equal(parsed.images[1].sha256, newImageSha);
      assert.ok(staged.has(parsed.images[1].upload_id));
      res.end(JSON.stringify({ id: projectId, name: parsed.name }));
      return;
    }

    if (req.method === "POST" && url.pathname === `/v1/projects/${projectId}/releases`) {
      const parsed = JSON.parse(bodyBuf.toString("utf8"));
      const uploaded = staged.get(parsed.app.upload_id);
      assert.ok(uploaded);
      assert.equal(sha256(uploaded.bytes), parsed.app.sha256);
      for (const partition of parsed.partitions ?? []) {
        const image = staged.get(partition.upload_id);
        assert.ok(image);
        assert.equal(image.bytes.length, partition.image_size);
        assert.equal(sha256(image.bytes), partition.sha256);
      }
      res.statusCode = 201;
      res.end(
        JSON.stringify({
          project_id: projectId,
          board_id: parsed.board_id,
          version: parsed.version,
          promoted: parsed.promote,
          app_slot_size: parsed.app_slot_size,
          partitions: parsed.partitions,
        }),
      );
      return;
    }

    if (req.method === "POST" && url.pathname === "/v1/projects") {
      res.statusCode = 201;
      res.end(JSON.stringify({ id: randomUUID() }));
      return;
    }

    res.statusCode = 404;
    res.end(JSON.stringify({ error: "not found" }));
  });

  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const apiUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    const imgExistingPath = join(work, "cover.webp");
    const imgNewPath = join(work, "shot.webp");
    await writeFile(imgExistingPath, existingImageBytes);
    await writeFile(imgNewPath, newImageBytes);

    const synced = await syncProjectMetadata({
      project: {
        slug: "indicator-basis",
        id: projectId,
        name: "Test Project",
        description: "Test description",
        repo_path: "projects/indicator-basis",
        images: [
          {
            file: "cover.webp",
            path: imgExistingPath,
            is_cover: true,
            content_type: "image/webp",
            size: existingImageBytes.length,
            sha256: existingImageSha,
          },
          {
            file: "shot.webp",
            path: imgNewPath,
            is_cover: false,
            content_type: "image/webp",
            size: newImageBytes.length,
            sha256: newImageSha,
          },
        ],
      },
      apiUrl,
      apiKey: "ak_test_personal_key",
    });
    assert.equal(synced.id, projectId);

    const appBytes = makeFakeAppBin({ chipId: 9, elfShaHex: "12".repeat(32) });
    const distDir = join(work, "dist");
    await mkdir(distDir, { recursive: true });
    await writeFile(join(distDir, "app.bin"), appBytes);
    const build = {
      project_slug: "indicator-basis",
      project_id: projectId,
      board_id: "seeed-studio/sensecap-indicator-d1",
      soc: "esp32s3",
      version: "0.1.0",
      sdk_version: "8.2.0",
      idf_version: "5.5.4",
      source_revision: "f".repeat(40),
      app: {
        file: "app.bin",
        size: appBytes.length,
        sha256: sha256(appBytes),
        elf_sha256: "12".repeat(32),
      },
    };
    await writeFile(join(distDir, "build.json"), JSON.stringify(build));

    const release = await publishReleaseDir({
      dir: distDir,
      apiUrl,
      apiKey: "ak_test_personal_key",
      promote: true,
    });
    assert.equal(release.status, 201);
    assert.equal(release.body.version, "0.1.0");
    assert.equal(release.body.promoted, true);

    const partitionBytes = Buffer.from("watcher partition image");
    const partition = {
      label: "storage", type: "data", subtype: "spiffs", size: 0x5f0000,
      file: "partitions/storage.bin", image_size: partitionBytes.length, sha256: sha256(partitionBytes),
    };
    const withLayout = {
      ...build,
      board_id: "seeed-studio/sensecap-watcher-w1-a",
      version: "0.2.0",
      app_slot_size: 0x800000,
      partitions: [partition],
    };
    const partitionImages = new Map([[partition.label, partitionBytes]]);
    assert.throws(() => validateReleaseBuild({
      ...withLayout,
      partitions: [{ ...partition, size: mutableTailSize(withLayout.board_id) }],
    }, appBytes, partitionImages), /exceeds the board mutable tail/);
    assert.throws(() => validateReleaseBuild(withLayout, appBytes, new Map([
      [partition.label, Buffer.alloc(partitionBytes.length)],
    ])), /does not match image_size or sha256/);

    await mkdir(join(distDir, "partitions"));
    await writeFile(join(distDir, partition.file), partitionBytes);
    await writeFile(join(distDir, "build.json"), JSON.stringify(withLayout));
    const custom = await publishReleaseDir({ dir: distDir, apiUrl, apiKey: "ak_test_personal_key" });
    assert.equal(custom.status, 201);
    assert.equal(custom.body.app_slot_size, withLayout.app_slot_size);
    assert.match(custom.body.partitions[0].upload_id, /.+/);
    assert.equal(custom.body.partitions[0].label, partition.label);
    assert.equal(custom.body.partitions[0].subtype, 0x82);
    assert.equal(custom.body.partitions[0].sha256, partition.sha256);

    const tmpRepo = join(work, "repo");
    await mkdir(join(tmpRepo, "projects", "demo"), { recursive: true });
    await writeFile(join(tmpRepo, "sdk.version"), "v8.2.0\n");
    await writeFile(join(tmpRepo, "projects", "demo", "main.c"), "void app_main(void) {}\n");
    await writeFile(
      join(tmpRepo, "projects", "demo", "project.json"),
      JSON.stringify({ name: "Demo", description: "Test", boards: ["seeed-studio/sensecap-indicator-d1"] }),
    );
    const created = await registerMissingProjects({
      root: tmpRepo,
      apiUrl,
      apiKey: "ak_test_personal_key",
    });
    assert.equal(created.length, 1);
    assert.equal(created[0].slug, "demo");
  } finally {
    server.close();
    await rm(work, { recursive: true, force: true });
  }
});

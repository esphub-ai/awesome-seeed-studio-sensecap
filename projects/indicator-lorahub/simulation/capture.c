// SPDX-License-Identifier: MIT
#include "lvgl.h"
#include "ui.h"
#include "view_pages.h"
#include <stdio.h>
#include <stdlib.h>

// Panel buffer from actual upstream LVGL 8 draws.
// Display brightness updates write to hardware; captures leave brightness fixed.
void brighness_update_callback(lv_event_t *e) { (void)e; }
void brighness_cfg_event_cb(lv_event_t *e) { (void)e; }
void display_cfg_apply_event_cb(lv_event_t *e) { (void)e; }

static lv_color_t panel[480 * 480];
static lv_color_t draw[480 * 40];
static void flush(lv_disp_drv_t *driver, const lv_area_t *area, lv_color_t *color)
{
    for (int y = area->y1; y <= area->y2; ++y)
        for (int x = area->x1; x <= area->x2; ++x)
            panel[y * 480 + x] = *color++;
    lv_disp_flush_ready(driver);
}
static void save(const char *path)
{
    lv_obj_invalidate(lv_scr_act());
    lv_refr_now(NULL);
    FILE *out = fopen(path, "wb");
    if (!out) exit(1);
    fprintf(out, "P6\n480 480\n255\n");
    for (int i = 0; i < 480 * 480; ++i) {
        lv_color32_t c;
        c.full = lv_color_to32(panel[i]);
        fputc(c.ch.red, out);
        fputc(c.ch.green, out);
        fputc(c.ch.blue, out);
    }
    fclose(out);
}
int main(void)
{
    lv_init();
    static lv_disp_draw_buf_t buffer;
    static lv_disp_drv_t driver;
    lv_disp_draw_buf_init(&buffer, draw, NULL, 480 * 40);
    lv_disp_drv_init(&driver);
    driver.hor_res = 480;
    driver.ver_res = 480;
    driver.draw_buf = &buffer;
    driver.flush_cb = flush;
    lv_disp_drv_register(&driver);
    ui_init();
    view_pages_init();
    lv_scr_load(ui_ScreenSetting);
    save("settings.ppm");
    lv_scr_load(objects.page_single_channel_gw);
    // Sample local configuration; no device or network is contacted.
    lv_label_set_text(objects.mactext, "02:00:00:00:00:01");
    lv_label_set_text(objects.euitext, "020000FFFF000001");
    lv_textarea_set_text(objects.adresstext, "gateway.example");
    lv_textarea_set_text(objects.porttext, "1700");
    lv_textarea_set_text(objects.freqtext, "868.100000");
    lv_textarea_set_text(objects.sntptext, "pool.ntp.org");
    save("gateway-settings.ppm");
    lv_obj_scroll_to_view(objects.rxchannelpanel, LV_ANIM_OFF);
    save("receive-channel.ppm");
    lv_dropdown_open(objects.spreadfactordw);
    save("spreading-factor.ppm");
}

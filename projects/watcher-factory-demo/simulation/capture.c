#include "ui.h"
#include <assert.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

enum { SIDE = 412 };
static lv_color_t framebuffer[SIDE * SIDE];

static void flush(lv_disp_drv_t *driver, const lv_area_t *area, lv_color_t *pixels)
{
    const size_t width = lv_area_get_width(area);
    for (int y = area->y1; y <= area->y2; ++y) {
        memcpy(&framebuffer[y * SIDE + area->x1], pixels, width * sizeof(*pixels));
        pixels += width;
    }
    lv_disp_flush_ready(driver);
}

static void capture(lv_obj_t *screen, const char *path)
{
    lv_scr_load(screen);
    lv_tick_inc(100);
    lv_timer_handler();
    lv_refr_now(NULL);
    assert(lv_scr_act() == screen);

    FILE *file = fopen(path, "wb");
    if (!file) {
        perror(path);
        exit(EXIT_FAILURE);
    }
    fprintf(file, "P6\n%d %d\n255\n", SIDE, SIDE);
    for (size_t i = 0; i < SIDE * SIDE; ++i) {
        lv_color32_t rgb = { .full = lv_color_to32(framebuffer[i]) };
        fputc(rgb.ch.red, file);
        fputc(rgb.ch.green, file);
        fputc(rgb.ch.blue, file);
    }
    if (fclose(file) != 0) {
        perror(path);
        exit(EXIT_FAILURE);
    }
    printf("Rendered %s (%d x %d)\n", path, SIDE, SIDE);
}

int main(void)
{
    lv_init();
    static lv_color_t lines[SIDE * 32];
    static lv_disp_draw_buf_t buffer;
    static lv_disp_drv_t driver;
    lv_disp_draw_buf_init(&buffer, lines, NULL, SIDE * 32);
    lv_disp_drv_init(&driver);
    driver.hor_res = SIDE;
    driver.ver_res = SIDE;
    driver.draw_buf = &buffer;
    driver.flush_cb = flush;
    lv_disp_drv_register(&driver);

    ui_init();
    assert(lv_scr_act() == ui_Page_Battery);
    puts("Upstream ui_init loaded the battery screen");
    capture(ui_Page_Home, "cover.ppm");
    capture(ui_Page_Set, "settings.ppm");
    capture(ui_Page_Network, "network.ppm");
    capture(ui_Page_Guidelive, "camera.ppm");
    return 0;
}

set(comps "$ENV{SENSECAP_SOURCE}/components")
idf_component_register(
    SRCS
        "${comps}/lora/sx126x_sensecap_board.c"
        "${comps}/lora/radio.c"
        "${comps}/lora/sx126x.c"
        "${comps}/lora/timer.c"
        "${comps}/bsp/src/boards/bsp_board.c"
        "${comps}/bsp/src/boards/sensecap_indicator_board.c"
        "${comps}/bsp/src/boards/lcd_panel_config.c"
        "${comps}/bsp/src/peripherals/bsp_btn.c"
        "${comps}/bsp/src/peripherals/bsp_i2c.c"
        "${comps}/bsp/src/peripherals/bsp_lcd.c"
        "${comps}/bsp/src/indev/indev.c"
        "${comps}/bsp/src/indev/indev_tp.c"
        "${comps}/bus/i2c_bus.c"
        "${comps}/i2c_devices/io_expander/tca9535.c"
        "${comps}/i2c_devices/touch_panel/ft5x06.c"
        "${comps}/iot_button/iot_button.c"
        "${comps}/iot_button/button_gpio.c"
    INCLUDE_DIRS
        "${comps}/lora"
        "${comps}/bsp/include"
        "${comps}/bsp/src"
        "${comps}/bsp/src/boards"
        "${comps}/bsp/src/codec"
        "${comps}/bsp/src/indev"
        "${comps}/bus/include"
        "${comps}/i2c_devices/io_expander"
        "${comps}/i2c_devices/touch_panel/include"
        "${comps}/iot_button/include"
    REQUIRES driver esp_lcd esp_timer esp_adc esp_hw_support esp_rom)
target_compile_options(${COMPONENT_LIB} PRIVATE -Wno-error=deprecated-declarations -Wno-error=format)

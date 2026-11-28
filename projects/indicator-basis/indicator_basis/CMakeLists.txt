# Build the official Seeed Studio SenseCAP Indicator basis firmware from its immutable upstream commit.
if(NOT CMAKE_BUILD_EARLY_EXPANSION)
    include(FetchContent)
    FetchContent_Declare(sensecap_indicator
        URL https://codeload.github.com/Seeed-Solution/sensecap_indicator_esp32/tar.gz/77edb8d2b9a92fc67965c1b2d4a838f0d09a1800
        URL_HASH SHA256=95b26fbb5dd0c5070cb548f14d1ac8400925bd5dfd4912df55f4d2f9bc8109f7
        PATCH_COMMAND git apply --no-index --whitespace=nowarn "${CMAKE_CURRENT_LIST_DIR}/esphub.patch")
    FetchContent_GetProperties(sensecap_indicator)
    if(NOT sensecap_indicator_POPULATED)
        FetchContent_Populate(sensecap_indicator)
    endif()

    set(demo "${sensecap_indicator_SOURCE_DIR}/examples/indicator_basis/main")
    set(comps "${sensecap_indicator_SOURCE_DIR}/components")

    file(GLOB_RECURSE demo_sources
        "${demo}/ui/*.c"
        "${demo}/model/*.c"
        "${demo}/view/*.c"
        "${demo}/controller/*.c"
        "${demo}/util/*.c")
    set(sources
        "${demo}/main.c"
        "${demo}/lv_port.c"
        ${demo_sources}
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
        "${comps}/iot_button/button_gpio.c")
    set_source_files_properties("${demo}/main.c" PROPERTIES COMPILE_DEFINITIONS "app_main=indicator_basis_main")

    set(includes
        "${demo}"
        "${demo}/ui"
        "${demo}/model"
        "${demo}/view"
        "${demo}/controller"
        "${demo}/util"
        "${comps}/bsp/include"
        "${comps}/bsp/src"
        "${comps}/bsp/src/boards"
        "${comps}/bsp/src/codec"
        "${comps}/bsp/src/indev"
        "${comps}/bus/include"
        "${comps}/i2c_devices/io_expander"
        "${comps}/i2c_devices/touch_panel/include"
        "${comps}/iot_button/include")
endif()

idf_component_register(SRCS ${sources} PRIV_INCLUDE_DIRS ${includes}
    PRIV_REQUIRES eh_agent driver esp_lcd esp_wifi esp_netif esp_http_client esp-tls
    esp_event esp_timer nvs_flash json lwip mbedtls)

if(NOT CMAKE_BUILD_EARLY_EXPANSION)
    target_add_binary_data(${COMPONENT_LIB} "${demo}/timeapi_cert.pem" TEXT)
    target_compile_options(${COMPONENT_LIB} PRIVATE -Wno-format -Wno-pointer-sign -Wno-discarded-qualifiers -Wno-unused-variable -Wno-unused-function -Wno-return-type)
endif()

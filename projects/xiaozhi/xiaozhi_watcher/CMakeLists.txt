# Build upstream 78/xiaozhi-esp32 (Seeed Studio SenseCAP Watcher) from immutable source.
if(NOT CMAKE_BUILD_EARLY_EXPANSION)
    include(FetchContent)
    FetchContent_Declare(xiaozhi_src
        URL https://codeload.github.com/78/xiaozhi-esp32/tar.gz/9f0dafb2b802bcefcda95ade15c1da41d1f91e27
        URL_HASH SHA256=6e890ebde0f164c978a037538fcc34571489d48e0841357bd9a3632bff918a81
        PATCH_COMMAND git apply --no-index --whitespace=nowarn "${CMAKE_CURRENT_LIST_DIR}/esphub.patch")
    FetchContent_GetProperties(xiaozhi_src)
    if(NOT xiaozhi_src_POPULATED)
        FetchContent_Populate(xiaozhi_src)
    endif()

    set(demo "${xiaozhi_src_SOURCE_DIR}/main")
    set(BOARD_DIR "sensecap-watcher")
    set(BOARD_TYPE "sensecap-watcher")
    set(BOARD_NAME "sensecap-watcher")
    set(BOARD_MANUFACTURER "seeed-studio")
    set(BUILTIN_TEXT_FONT font_noto_sans_basic_30_4)
    set(BUILTIN_ICON_FONT font_material_symbols_20_4)
    set(DEFAULT_EMOJI_COLLECTION noto-color-emoji_128)
    set(TEXT_FONT_SIZE 30)
    set(TEXT_FONT_BPP 4)

    if(CONFIG_LANGUAGE_ZH_TW)
        set(LANG_DIR "zh-TW")
    elseif(CONFIG_LANGUAGE_EN_US)
        set(LANG_DIR "en-US")
    elseif(CONFIG_LANGUAGE_JA_JP)
        set(LANG_DIR "ja-JP")
    else()
        set(LANG_DIR "zh-CN")
    endif()

    set(LANG_HEADER "${demo}/assets/lang_config.h")
    execute_process(
        COMMAND python3 "${xiaozhi_src_SOURCE_DIR}/scripts/gen_lang.py"
                --language "${LANG_DIR}"
                --output "${LANG_HEADER}"
        RESULT_VARIABLE gen_lang_result
    )
    if(NOT gen_lang_result EQUAL 0)
        message(FATAL_ERROR "Failed to generate ${LANG_HEADER} for ${LANG_DIR}")
    endif()

    file(GLOB lang_sounds "${demo}/assets/locales/${LANG_DIR}/*.ogg")
    if(NOT LANG_DIR STREQUAL "en-US")
        file(GLOB en_us_sounds "${demo}/assets/locales/en-US/*.ogg")
        set(existing_names "")
        foreach(sound_file ${lang_sounds})
            get_filename_component(fname ${sound_file} NAME)
            list(APPEND existing_names ${fname})
        endforeach()
        foreach(en_sound ${en_us_sounds})
            get_filename_component(fname ${en_sound} NAME)
            if(NOT ${fname} IN_LIST existing_names)
                list(APPEND lang_sounds ${en_sound})
            endif()
        endforeach()
    endif()
    file(GLOB common_sounds "${demo}/assets/common/*.ogg")

    file(GLOB board_sources
        "${demo}/boards/${BOARD_DIR}/*.cc"
        "${demo}/boards/${BOARD_DIR}/*.c"
    )

    set(sources
        "${demo}/audio/audio_codec.cc"
        "${demo}/audio/audio_debugger.cc"
        "${demo}/audio/audio_service.cc"
        "${demo}/audio/demuxer/ogg_demuxer.cc"
        "${demo}/audio/codecs/no_audio_codec.cc"
        "${demo}/audio/codecs/es8311_audio_codec.cc"
        "${demo}/audio/codecs/dummy_audio_codec.cc"
        "${demo}/audio/engines/afe_audio_engine.cc"
        "${demo}/audio/wake_words/custom_wake_word.cc"
        "${demo}/audio/wake_words/wake_word_audio_cache.cc"
        "${demo}/notify/notify_player.cc"
        "${demo}/led/single_led.cc"
        "${demo}/display/display.cc"
        "${demo}/display/text_glyph.cc"
        "${demo}/display/lcd_display.cc"
        "${demo}/display/lvgl_display/lvgl_display.cc"
        "${demo}/display/lvgl_display/emoji_collection.cc"
        "${demo}/display/lvgl_display/lvgl_theme.cc"
        "${demo}/display/lvgl_display/lvgl_font.cc"
        "${demo}/display/lvgl_display/dynamic_glyph_cache.cc"
        "${demo}/display/lvgl_display/lvgl_image.cc"
        "${demo}/display/lvgl_display/gif/lvgl_gif.cc"
        "${demo}/display/lvgl_display/gif/gifdec.c"
        "${demo}/display/lvgl_display/jpg/image_to_jpeg.cpp"
        "${demo}/display/lvgl_display/jpg/jpeg_to_image.c"
        "${demo}/protocols/protocol.cc"
        "${demo}/protocols/text_glyph_payload.cc"
        "${demo}/protocols/mqtt_protocol.cc"
        "${demo}/protocols/websocket_protocol.cc"
        "${demo}/mcp_server.cc"
        "${demo}/mcp_tools.cc"
        "${demo}/system_info.cc"
        "${demo}/application.cc"
        "${demo}/ota.cc"
        "${demo}/settings.cc"
        "${demo}/device_state_machine.cc"
        "${demo}/assets.cc"
        "${demo}/main.cc"
        "${demo}/boards/common/board.cc"
        "${demo}/boards/common/wifi_board.cc"
        "${demo}/boards/common/portal_settings.cc"
        "${demo}/boards/common/backlight.cc"
        "${demo}/boards/common/button.cc"
        "${demo}/boards/common/i2c_device.cc"
        "${demo}/boards/common/knob.cc"
        "${demo}/boards/common/power_save_timer.cc"
        "${demo}/boards/common/press_to_talk_mcp_tool.cc"
        "${demo}/boards/common/sleep_timer.cc"
        "${demo}/boards/common/system_reset.cc"
        ${board_sources}
    )

    set_source_files_properties("${demo}/main.cc" PROPERTIES COMPILE_DEFINITIONS "app_main=xiaozhi_main")
    set(includes
        "${demo}"
        "${demo}/display"
        "${demo}/display/lvgl_display"
        "${demo}/display/lvgl_display/jpg"
        "${demo}/audio"
        "${demo}/audio/demuxer"
        "${demo}/protocols"
        "${demo}/boards/common"
        "${demo}/boards/${BOARD_DIR}"
    )
endif()

idf_component_register(
    SRCS ${sources}
    EMBED_FILES ${lang_sounds} ${common_sounds}
    PRIV_INCLUDE_DIRS ${includes}
    PRIV_REQUIRES eh_agent driver esp_wifi esp_netif esp_event esp_http_client esp_http_server
        esp-tls esp_timer esp_lcd esp_psram esp_pm esp_partition esp_app_format app_update
        efuse mbedtls json nvs_flash fatfs spi_flash pthread http_parser esp_adc console
        esp_driver_gpio esp_driver_uart esp_driver_spi esp_driver_i2c esp_driver_i2s
        esp_driver_ledc esp_driver_usb_serial_jtag
    WHOLE_ARCHIVE
)

if(NOT CMAKE_BUILD_EARLY_EXPANSION)
    target_compile_options(${COMPONENT_LIB} PRIVATE
        $<$<COMPILE_LANGUAGE:CXX>:-std=gnu++23>
        -Wno-missing-field-initializers)
    target_compile_definitions(${COMPONENT_LIB}
        PRIVATE BOARD_TYPE=\"${BOARD_TYPE}\" BOARD_NAME=\"${BOARD_NAME}\"
        PRIVATE BOARD_MANUFACTURER=\"${BOARD_MANUFACTURER}\"
        PRIVATE BUILTIN_TEXT_FONT=${BUILTIN_TEXT_FONT} BUILTIN_ICON_FONT=${BUILTIN_ICON_FONT}
        PRIVATE TEXT_FONT_SIZE=${TEXT_FONT_SIZE} TEXT_FONT_BPP=${TEXT_FONT_BPP})

    if(CONFIG_FLASH_DEFAULT_ASSETS)
        idf_build_get_property(build_components BUILD_COMPONENTS)
        foreach(comp ${build_components})
            if(comp MATCHES "espressif__esp-sr")
                idf_component_get_property(ESP_SR_COMPONENT_PATH ${comp} COMPONENT_DIR)
                set(ESP_SR_MODEL_PATH "${ESP_SR_COMPONENT_PATH}/model")
            elseif(comp MATCHES "xiaozhi-fonts")
                idf_component_get_property(NOTO_FONTS_PATH ${comp} COMPONENT_DIR)
            endif()
        endforeach()

        set(GENERATED_ASSETS_BIN "${CMAKE_BINARY_DIR}/generated_assets.bin")
        set(BUILD_ARGS
            "--sdkconfig" "${SDKCONFIG}"
            "--output" "${GENERATED_ASSETS_BIN}"
            "--builtin_text_font" "${BUILTIN_TEXT_FONT}"
            "--emoji_collection" "${DEFAULT_EMOJI_COLLECTION}"
            "--esp_sr_model_path" "${ESP_SR_MODEL_PATH}"
            "--noto_fonts_path" "${NOTO_FONTS_PATH}"
        )
        partition_table_get_partition_info(assets_partition_size "--partition-name assets" "size")
        if(assets_partition_size)
            list(APPEND BUILD_ARGS "--max_size" "${assets_partition_size}")
        endif()

        add_custom_command(
            OUTPUT "${GENERATED_ASSETS_BIN}"
            COMMAND python3 "${xiaozhi_src_SOURCE_DIR}/scripts/build_default_assets.py" ${BUILD_ARGS}
            DEPENDS "${SDKCONFIG}" "${xiaozhi_src_SOURCE_DIR}/scripts/build_default_assets.py"
            COMMENT "Building default Xiaozhi assets.bin for SenseCAP Watcher"
            VERBATIM
        )
        add_custom_target(generated_default_assets ALL DEPENDS "${GENERATED_ASSETS_BIN}")
        esptool_py_flash_to_partition(flash "assets" "${GENERATED_ASSETS_BIN}")
        add_dependencies(flash generated_default_assets)
    endif()
endif()

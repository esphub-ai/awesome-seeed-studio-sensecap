# Build the official Seeed Studio SenseCAP Watcher knob_rgb example from its immutable upstream commit.
if(NOT CMAKE_BUILD_EARLY_EXPANSION)
    include(FetchContent)
    FetchContent_Declare(sensecap_watcher
        URL https://codeload.github.com/Seeed-Studio/SenseCAP-Watcher-Firmware/tar.gz/8e37f7ccd3d836bb99f483e0f6e74e8252406644
        URL_HASH SHA256=cb1feb9590e97ef87bf963519d8222d92cfe41ee61e80c4d0e15a5c0268d61e7
        PATCH_COMMAND git apply --no-index --whitespace=nowarn "${CMAKE_CURRENT_LIST_DIR}/esphub.patch")
    FetchContent_GetProperties(sensecap_watcher)
    if(NOT sensecap_watcher_POPULATED)
        FetchContent_Populate(sensecap_watcher)
    endif()

    set(demo "${sensecap_watcher_SOURCE_DIR}/examples/knob_rgb/main")
    set(sources "${demo}/knob_rgb.c")
    set_source_files_properties("${demo}/knob_rgb.c" PROPERTIES
        COMPILE_DEFINITIONS "app_main=knob_rgb_main;ESPHUB_KNOB_RGB_ONLY=1")
    set(includes
        "${demo}"
        "${sensecap_watcher_SOURCE_DIR}/components/sensecap-watcher/include")
endif()

idf_component_register(SRCS ${sources} PRIV_INCLUDE_DIRS ${includes}
    PRIV_REQUIRES eh_agent driver esp_timer)

if(NOT CMAKE_BUILD_EARLY_EXPANSION)
    target_compile_options(${COMPONENT_LIB} PRIVATE -Wno-unused-variable -Wno-unused-function)
endif()

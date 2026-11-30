include(FetchContent)
FetchContent_Declare(watcher_factory
    URL https://codeload.github.com/Seeed-Studio/SenseCAP-Watcher-Firmware/tar.gz/8e37f7ccd3d836bb99f483e0f6e74e8252406644
    URL_HASH SHA256=cb1feb9590e97ef87bf963519d8222d92cfe41ee61e80c4d0e15a5c0268d61e7
    PATCH_COMMAND git apply --no-index --whitespace=nowarn "${CMAKE_CURRENT_LIST_DIR}/esphub.patch"
    COMMAND "${CMAKE_COMMAND}" -E rename examples/factory_firmware/main examples/factory_firmware/watcher_factory)
FetchContent_GetProperties(watcher_factory)
if(NOT watcher_factory_POPULATED)
    FetchContent_Populate(watcher_factory)
endif()
list(APPEND EXTRA_COMPONENT_DIRS "${watcher_factory_SOURCE_DIR}/examples/factory_firmware/watcher_factory")

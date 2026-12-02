include(FetchContent)
FetchContent_Declare(watcher_speech_recognize
    URL https://codeload.github.com/Seeed-Studio/SenseCAP-Watcher-Firmware/tar.gz/8e37f7ccd3d836bb99f483e0f6e74e8252406644
    URL_HASH SHA256=cb1feb9590e97ef87bf963519d8222d92cfe41ee61e80c4d0e15a5c0268d61e7
    PATCH_COMMAND git apply --no-index --whitespace=nowarn "${CMAKE_CURRENT_LIST_DIR}/esphub.patch"
    COMMAND "${CMAKE_COMMAND}" -E rename examples/speech_recognize/main examples/speech_recognize/watcher_speech_recognize)
FetchContent_GetProperties(watcher_speech_recognize)
if(NOT watcher_speech_recognize_POPULATED)
    FetchContent_Populate(watcher_speech_recognize)
endif()
list(APPEND EXTRA_COMPONENT_DIRS "${watcher_speech_recognize_SOURCE_DIR}/examples/speech_recognize/watcher_speech_recognize")

# GitHub source archives omit the nested rLottie git submodule referenced by components/rlottie.
FetchContent_Declare(watcher_rlottie
    URL https://codeload.github.com/Maxwelltoo/rlottie/tar.gz/b13497a95b0f7b92d3ed0e45d6b1dbf93d13944f
    URL_HASH SHA256=8fe8d8bb0ab5c87aad356031fce2af95b5eb259373f4ea814eb787df3d544e2c
    SOURCE_DIR "${watcher_speech_recognize_SOURCE_DIR}/components/rlottie/rlottie")
FetchContent_GetProperties(watcher_rlottie)
if(NOT watcher_rlottie_POPULATED)
    FetchContent_Populate(watcher_rlottie)
endif()

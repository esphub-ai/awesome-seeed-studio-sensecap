include(FetchContent)
FetchContent_Declare(indicator_source
    URL https://codeload.github.com/Seeed-Solution/SenseCAP_Indicator_ESP32/tar.gz/77edb8d2b9a92fc67965c1b2d4a838f0d09a1800
    URL_HASH SHA256=95b26fbb5dd0c5070cb548f14d1ac8400925bd5dfd4912df55f4d2f9bc8109f7
    PATCH_COMMAND git apply --no-index --whitespace=nowarn "${CMAKE_CURRENT_LIST_DIR}/esphub.patch")
FetchContent_GetProperties(indicator_source)
if(NOT indicator_source_POPULATED)
    FetchContent_Populate(indicator_source)
endif()
set(ENV{SENSECAP_SOURCE} "${indicator_source_SOURCE_DIR}")
foreach(component radio_drivers smtc_ral liblorahub)
    list(APPEND EXTRA_COMPONENT_DIRS "${indicator_source_SOURCE_DIR}/components/${component}")
endforeach()
list(APPEND EXTRA_COMPONENT_DIRS "${CMAKE_CURRENT_LIST_DIR}/lora")

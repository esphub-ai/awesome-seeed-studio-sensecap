#pragma once
#include <stdio.h>
// Only the two gateway buttons post hardware commands from the upstream UI file.
#define view_event_handle 0
#define VIEW_EVENT_BASE 0
#define VIEW_EVENT_LORAHUB_REBOOT 1
#define VIEW_EVENT_LORAHUB_CONFIGURE 2
#define portMAX_DELAY 0
#define esp_event_post_to(...) (0)

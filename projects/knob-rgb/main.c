// SPDX-License-Identifier: MIT
#include "eh_agent.h"

extern void knob_rgb_main(void);

void app_main(void)
{
    ESP_ERROR_CHECK(eh_agent_start());
    knob_rgb_main();
}

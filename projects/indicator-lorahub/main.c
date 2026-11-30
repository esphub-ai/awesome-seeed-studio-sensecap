// SPDX-License-Identifier: MIT
#include "eh_agent.h"

void indicator_lorahub_main(void);

void app_main(void)
{
    ESP_ERROR_CHECK(eh_agent_start());
    indicator_lorahub_main();
}

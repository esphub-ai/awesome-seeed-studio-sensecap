// SPDX-License-Identifier: MIT
#include "eh_agent.h"

extern void indicator_basis_main(void);

void app_main(void)
{
    ESP_ERROR_CHECK(eh_agent_start());
    indicator_basis_main();
}

// SPDX-License-Identifier: Apache-2.0
#include "eh_agent.h"
#include "esp_err.h"

extern void qrcode_reader_main(void);

void app_main(void)
{
    ESP_ERROR_CHECK(eh_agent_start());
    ESP_ERROR_CHECK(eh_manage_wifi());
    qrcode_reader_main();
}

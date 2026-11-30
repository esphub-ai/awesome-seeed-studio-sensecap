#include "eh_agent.h"
#include "esp_err.h"

void watcher_factory_main(void);

void app_main(void)
{
    ESP_ERROR_CHECK(eh_agent_start());
    watcher_factory_main();
}

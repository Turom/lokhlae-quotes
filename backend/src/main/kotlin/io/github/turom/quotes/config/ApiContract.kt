package io.github.turom.quotes.config

import io.swagger.v3.oas.annotations.OpenAPIDefinition
import io.swagger.v3.oas.annotations.info.Info
import io.swagger.v3.oas.annotations.servers.Server
import org.springframework.context.annotation.Configuration

/** The header of `api/openapi.json`. The rest of that file comes from the controllers. */
@Configuration
@OpenAPIDefinition(
    info =
        Info(
            title = "Lokhlae quotes",
            // The same number as in the paths. A breaking change after 1.0 means a v2 beside the v1.
            version = "v1",
        ),
    // The frontend and the API share one address.
    servers = [Server(url = "/")],
)
class ApiContract

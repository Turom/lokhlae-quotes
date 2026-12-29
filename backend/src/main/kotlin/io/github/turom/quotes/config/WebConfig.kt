package io.github.turom.quotes.config

import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.web.servlet.FlashMap
import org.springframework.web.servlet.FlashMapManager

@Configuration
class WebConfig {
    /**
     * Turns off the "flash" messages of Spring MVC, made for sites with HTML forms. For them, Spring MVC reads the session
     * at every request. The sessions are in PostgreSQL, so a user who reads the public pages would pay for it.
     */
    @Bean
    fun flashMapManager(): FlashMapManager =
        object : FlashMapManager {
            override fun retrieveAndUpdate(
                request: HttpServletRequest,
                response: HttpServletResponse,
            ): FlashMap? = null

            override fun saveOutputFlashMap(
                flashMap: FlashMap,
                request: HttpServletRequest,
                response: HttpServletResponse,
            ) = Unit
        }
}

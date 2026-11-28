import type { TrackedEvent } from "@/types/recommendation";

export const eventService = {
  /**
   * O Swagger não expõe endpoint de eventos, então o lote não sai do navegador
   * (antes ele gerava um POST /events que respondia 404). O rastreador continua
   * saneando e enfileirando; quando existir uma rota, basta enviá-la aqui.
   */
  async sendBatch(events: TrackedEvent[]): Promise<void> {
    void events;
  },
};

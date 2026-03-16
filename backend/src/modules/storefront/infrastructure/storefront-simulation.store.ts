import { Injectable } from '@nestjs/common';

export type StorefrontSimulationFormat = 'html' | 'pdf';

export type StorefrontSimulationDocument = {
  id: string;
  format: StorefrontSimulationFormat;
  fileName: string;
  contentType: string;
  content: Buffer;
};

@Injectable()
export class StorefrontSimulationStore {
  private readonly simulations = new Map<
    string,
    Map<StorefrontSimulationFormat, StorefrontSimulationDocument>
  >();

  save(document: StorefrontSimulationDocument) {
    const byFormat =
      this.simulations.get(document.id) ??
      new Map<StorefrontSimulationFormat, StorefrontSimulationDocument>();
    byFormat.set(document.format, document);
    this.simulations.set(document.id, byFormat);
  }

  findById(id: string, format: StorefrontSimulationFormat = 'html') {
    return this.simulations.get(id)?.get(format) ?? null;
  }
}

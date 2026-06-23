import { v4 as uuidv4 } from 'uuid';

export class UniqueEntityID {
  private value: string;

  constructor(id?: string) {
    this.value = id ?? uuidv4();
  }

  public toString(): string {
    return this.value;
  }
}

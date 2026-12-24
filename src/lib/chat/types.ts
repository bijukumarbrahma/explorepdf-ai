export type Citation = { id: string; page: number };
export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  citations?: Citation[];
};

export type ChatHistory = Record<string, ChatMessage[]>;

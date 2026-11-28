import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import {
  HumanMessage,
  SystemMessage,
  ToolMessage
} from "@langchain/core/messages";
import { config } from "../config.js";
import { createXPostTool } from "../tools/xPostTool.js";

const model = new ChatGoogleGenerativeAI({
  apiKey: config.googleApiKey,
  model: config.geminiModel,
  temperature: 0
});

const systemMessage = new SystemMessage(
  [
    "You are an X posting assistant.",
    "You can publish posts only through the create_x_post tool.",
    "When the user explicitly asks to publish, post, or send something to X, use the tool.",
    "Do not invent a successful post. The tool result is the source of truth.",
    "If the user asks for a draft only, do not publish it.",
    "Keep responses short and state the actual result."
  ].join(" ")
);

export async function runAgent({ message }) {
  const xPostTool = createXPostTool();
  const tools = [xPostTool];
  const modelWithTools = model.bindTools(tools);

  const messages = [
    systemMessage,
    new HumanMessage(message)
  ];

  for (let step = 0; step < 5; step++) {
    const response = await modelWithTools.invoke(messages);
    messages.push(response);

    if (!response.tool_calls?.length) {
      return response.content;
    }

    for (const toolCall of response.tool_calls) {
      const selectedTool = tools.find(
        (item) => item.name === toolCall.name
      );

      if (!selectedTool) {
        throw new Error(`Unknown tool requested: ${toolCall.name}`);
      }

      let toolResult;

      try {
        toolResult = await selectedTool.invoke(toolCall.args);
      } catch (error) {
        toolResult = {
          success: false,
          error: error.message
        };
      }

      messages.push(
        new ToolMessage({
          content: JSON.stringify(toolResult),
          tool_call_id: toolCall.id
        })
      );
    }
  }

  throw new Error("Agent stopped after reaching the maximum tool-call steps.");
}

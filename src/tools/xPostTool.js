import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { createPost } from "../x/xApi.js";

export function createXPostTool() {
  return tool(async ({ text }) => {
    const result = await createPost(text);
    return {
      success: true,
      message: "Post created successfully.",
      postId: result.data?.id ?? null,
      text: result.data?.text ?? text
    };
  }, {
    name: "create_x_post",
    description: "Publish exactly one post to the connected X account. Use only when the user explicitly asks to publish. Never claim success unless the tool succeeds.",
    schema: z.object({
      text: z.string().trim().min(1).max(280).describe("Exact post text, maximum 280 characters.")
    })
  });
}

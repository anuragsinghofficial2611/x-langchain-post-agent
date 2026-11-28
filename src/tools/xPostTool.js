import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { config } from "../config.js";
import { createPost } from "../x/xApi.js";

export function createXPostTool() {
  return tool(
    async ({ text }) => {
      try {
        const result = await createPost(config.x.accessToken, text);

        return {
          success: true,
          message: "Post created successfully.",
          postId: result.data?.id ?? null,
          text: result.data?.text ?? text
        };
      } catch (error) {
        throw new Error(error.message);
      }
    },
    {
      name: "create_x_post",
      description:
        "Publish exactly one post to the configured X account. Use this tool only when the user explicitly asks you to publish, post, or send content to X. Never claim a post was published unless this tool succeeds.",
      schema: z.object({
        text: z
          .string()
          .trim()
          .min(1)
          .max(280)
          .describe("The exact text to publish to X. Maximum 280 characters.")
      })
    }
  );
}

import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { createPost } from "../x/xApi.js";

export function createXPostTool(getConnection) {
  return tool(
    async ({ text }) => {
      const connection = getConnection();

      if (!connection?.accessToken) {
        throw new Error(
          "X is not connected. Connect your X account at /auth/x first."
        );
      }

      try {
        const result = await createPost(connection.accessToken, text);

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
        "Publish exactly one post to the authenticated user's X account. Use this tool only when the user explicitly asks you to publish/post/send content to X. Never claim a post was published unless this tool succeeds.",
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

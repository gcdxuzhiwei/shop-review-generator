import { HttpException, HttpStatus, Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import axios, { AxiosError } from "axios";
import { GenerateReviewDto } from "./dto/generate-review.dto";
import { REVIEW_SYSTEM_PROMPT } from "./prompt";

interface DeepSeekChatResponse {
  error?: { message?: string };
  choices?: Array<{
    message: {
      role: string;
      content: string;
    };
  }>;
}

@Injectable()
export class ReviewService {
  private readonly logger = new Logger(ReviewService.name);

  constructor(private readonly config: ConfigService) {}

  async generate(dto: GenerateReviewDto): Promise<{ review: string }> {
    const apiKey = this.config.get<string>("DEEPSEEK_API_KEY");
    const baseUrl = "https://api.deepseek.com/v1";
    const model = "deepseek-flash";

    if (!apiKey || apiKey.startsWith("sk-your-")) {
      throw new HttpException(
        "DeepSeek API Key 未配置，请在 backend/.env 中填写 DEEPSEEK_API_KEY",
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    const messages = [
      { role: "system", content: REVIEW_SYSTEM_PROMPT },
      {
        role: "user",
        content: JSON.stringify({
          店铺名称: dto.shopName.trim(),
          店铺类型: dto.shopType?.trim() || undefined,
          本次体验笔记: dto.experienceNotes?.trim() || undefined,
        }),
      },
    ];

    try {
      const { data } = await axios.post<DeepSeekChatResponse>(
        `${baseUrl.replace(/\/$/, "")}/chat/completions`,
        {
          model,
          messages,
          thinking: { type: "disabled" },
          tools: [{ type: "deepseek_web_search" }],
        },
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          timeout: 60_000,
        },
      );

      const content = data?.choices?.[0]?.message?.content?.trim();
      if (!content) {
        throw new HttpException(
          data?.error?.message || "AI 未返回有效内容，请稍后重试",
          HttpStatus.BAD_GATEWAY,
        );
      }
      return { review: content };
    } catch (err) {
      if (err instanceof HttpException) throw err;

      const axiosErr = err as AxiosError<any>;
      const status = axiosErr.response?.status;
      const detail =
        axiosErr.response?.data?.error?.message ||
        axiosErr.response?.data?.message ||
        axiosErr.message ||
        "未知错误";
      this.logger.error(`调用 DeepSeek 失败: ${status ?? ""} ${detail}`);

      throw new HttpException(
        `调用 AI 服务失败：${detail}`,
        HttpStatus.BAD_GATEWAY,
      );
    }
  }
}

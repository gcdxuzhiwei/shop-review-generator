import { FormEvent, KeyboardEvent, useRef, useState } from "react";
import "./App.css";

interface GenerateResponse {
  review?: string;
  message?: string | string[];
}

export default function App() {
  const [shopName, setShopName] = useState("");
  const [shopType, setShopType] = useState("");
  const [experienceNotes, setExperienceNotes] = useState("");
  const [review, setReview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  // IME 组合输入中标记（避免中文输入 Enter 误触发）
  const composingRef = useRef(false);

  const handleGenerate = async () => {
    if (loading) return;
    if (!shopName.trim()) {
      setError("请先输入店铺名称");
      return;
    }
    setLoading(true);
    setError("");
    setReview(null);
    setCopied(false);

    try {
      const res = await fetch("/api/review/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shopName: shopName.trim(),
          shopType: shopType.trim() || undefined,
          experienceNotes: experienceNotes.trim() || undefined,
        }),
      });

      const data: GenerateResponse = await res.json();

      if (!res.ok) {
        const msg = Array.isArray(data.message)
          ? data.message.join("；")
          : data.message || "生成失败，请稍后重试";
        throw new Error(msg);
      }

      setReview(data.review || null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    handleGenerate();
  };

  const handleInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !composingRef.current) {
      e.preventDefault();
      handleGenerate();
    }
  };

  const handleCopy = async () => {
    if (!review?.trim()) return;
    try {
      await navigator.clipboard.writeText(review);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = review;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="page">
      {/* Background blobs */}
      <div className="blobs" aria-hidden="true">
        <span className="blob blob-1" />
        <span className="blob blob-2" />
        <span className="blob blob-3" />
      </div>

      <main className="card">
        {/* Header */}
        <header className="header">
          <div className="brand-icon" aria-hidden="true">
            🍜
          </div>
          <span className="badge">AI Powered</span>
          <h1>
            AI 探店<em>点评</em>生成器
          </h1>
          <p>把实际体验整理成可编辑的点评草稿</p>
        </header>

        {/* Form */}
        <form className="form" onSubmit={handleSubmit} noValidate>
          <label className="field">
            <span className="label">
              店铺名称<em>*</em>
            </span>
            <input
              className="input"
              type="text"
              inputMode="text"
              autoComplete="off"
              placeholder="例如：老王牛肉面"
              value={shopName}
              maxLength={50}
              onChange={(e) => setShopName(e.target.value)}
              onCompositionStart={() => (composingRef.current = true)}
              onCompositionEnd={() => (composingRef.current = false)}
              onKeyDown={handleInputKeyDown}
            />
          </label>

          <label className="field">
            <span className="label">店铺类型（可选）</span>
            <input
              className="input"
              type="text"
              inputMode="text"
              autoComplete="off"
              placeholder="例如：川菜 / 咖啡馆 / 理发店"
              value={shopType}
              maxLength={30}
              onChange={(e) => setShopType(e.target.value)}
              onCompositionStart={() => (composingRef.current = true)}
              onCompositionEnd={() => (composingRef.current = false)}
              onKeyDown={handleInputKeyDown}
            />
          </label>

          <label className="field">
            <span className="label">实际体验（可选）</span>
            <textarea
              className="input experience-input"
              placeholder="点了什么？哪样最喜欢？有介意的地方也可以写。"
              value={experienceNotes}
              maxLength={1000}
              rows={3}
              onChange={(e) => setExperienceNotes(e.target.value)}
            />
            <span className="field-hint">素材够时写 100–120 字，留空会生成待补充的草稿。</span>
          </label>

          <button
            className="btn primary"
            type="submit"
            disabled={loading}
            aria-busy={loading}
          >
            {loading ? (
              <span className="loading-dots">
                生成中
                <i />
                <i />
                <i />
              </span>
            ) : (
              "生成点评"
            )}
          </button>

          {error && (
            <div className="error" role="alert">
              {error}
            </div>
          )}
        </form>

        {/* Result */}
        {review !== null && (
          <section className="result">
            <div className="result-head">
              <label className="result-title" htmlFor="review-draft">
                点评草稿（可编辑）
              </label>
              <button
                className="btn ghost"
                type="button"
                onClick={handleCopy}
                disabled={!review.trim()}
              >
                {copied ? "✓ 已复制" : "复制"}
              </button>
            </div>
            <textarea
              id="review-draft"
              className="input review-text"
              value={review}
              rows={5}
              onChange={(e) => {
                setReview(e.target.value);
                setCopied(false);
              }}
            />
          </section>
        )}
      </main>

      <footer className="footer">Powered by DeepSeek · NestJS + Rsbuild</footer>
    </div>
  );
}

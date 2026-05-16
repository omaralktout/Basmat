import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { ArrowLeft, ArrowRight, Check, Download, Heart, RotateCcw, Sparkles } from "lucide-react";
import logo from "./assets/logo.jfif";
import { questions, type SurveyQuestion } from "./surveyData";
import "./styles.css";

type AnswerValue = string | number | string[];
type Answers = Record<number, AnswerValue>;

type Screen = "welcome" | "survey" | "done";

const STORAGE_KEY = "basmat-narjis-survey-answers";
const QUESTIONS_PER_PAGE = 4;

function classNames(...values: Array<string | false | undefined>) {
  return values.filter(Boolean).join(" ");
}

function isAnswered(question: SurveyQuestion, answers: Answers) {
  const value = answers[question.id];
  if (question.type === "multi") return Array.isArray(value) && value.length > 0;
  if (question.type === "text") return typeof value === "string" && value.trim().length > 0;
  return value !== undefined && value !== null && value !== "";
}

function App() {
  const [screen, setScreen] = useState<Screen>("welcome");
  const [page, setPage] = useState(0);
  const [answers, setAnswers] = useState<Answers>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const pages = useMemo(() => {
    const chunks: SurveyQuestion[][] = [];
    for (let i = 0; i < questions.length; i += QUESTIONS_PER_PAGE) {
      chunks.push(questions.slice(i, i + QUESTIONS_PER_PAGE));
    }
    return chunks;
  }, []);

  const currentQuestions = pages[page] ?? [];
  const answeredCount = useMemo(() => questions.filter((q) => isAnswered(q, answers)).length, [answers]);
  const progress = Math.round((answeredCount / questions.length) * 100);
  const pageComplete = currentQuestions.every((q) => isAnswered(q, answers));
  const firstQuestionNo = currentQuestions[0]?.id ?? 1;
  const lastQuestionNo = currentQuestions[currentQuestions.length - 1]?.id ?? firstQuestionNo;
  const stageTitle = currentQuestions[0]?.stage ?? "استبيان رحلة المريضة";

  const scrollToTop = (behavior: ScrollBehavior = "smooth") => {
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    });
  };

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(answers));
  }, [answers]);

  useEffect(() => {
    if (screen === "survey" || screen === "done") {
      scrollToTop("auto");
    }
  }, [page, screen]);

  const setAnswer = (questionId: number, value: AnswerValue) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const toggleMulti = (questionId: number, option: string) => {
    const current = Array.isArray(answers[questionId]) ? (answers[questionId] as string[]) : [];
    setAnswer(questionId, current.includes(option) ? current.filter((x) => x !== option) : [...current, option]);
  };

  const goNext = () => {
    if (!pageComplete) return;
    if (page === pages.length - 1) {
      setScreen("done");
      return;
    }
    setPage((value) => Math.min(value + 1, pages.length - 1));
  };

  const goBack = () => {
    if (screen === "done") {
      setScreen("survey");
      setPage(pages.length - 1);
      return;
    }
    setPage((value) => Math.max(value - 1, 0));
  };

  const reset = () => {
    setAnswers({});
    setPage(0);
    setScreen("welcome");
    localStorage.removeItem(STORAGE_KEY);
  };

  const downloadJson = () => {
    const payload = questions.map((q) => ({
      id: q.id,
      stage: q.stage,
      question: q.title,
      answer: answers[q.id] ?? null,
    }));
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "basmat-narjis-survey-answers.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="app-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      <section className="survey-frame">
        <SurveyHeader answeredCount={answeredCount} progress={progress} onReset={reset} />

        {screen === "welcome" && <WelcomeCard onStart={() => setScreen("survey")} />}

        {screen === "survey" && (
          <section className="survey-card">
            <div className="survey-card-head">
              <div>
                <p className="mini-label">الأسئلة {firstQuestionNo} - {lastQuestionNo} من {questions.length}</p>
                <h2>{stageTitle}</h2>
              </div>
              <div className="page-chip">الصفحة {page + 1} / {pages.length}</div>
            </div>

            <div className="questions-stack">
              {currentQuestions.map((question) => (
                <QuestionBlock
                  key={question.id}
                  question={question}
                  value={answers[question.id]}
                  onSingle={(value) => setAnswer(question.id, value)}
                  onMulti={(option) => toggleMulti(question.id, option)}
                />
              ))}
            </div>

            <div className="actions sticky-actions">
              <button className="secondary-button" onClick={goBack} disabled={page === 0} type="button">
                <ArrowRight size={18} /> السابق
              </button>
              <button className="primary-button" onClick={goNext} disabled={!pageComplete} type="button">
                {page === pages.length - 1 ? "إنهاء الاستبيان" : "التالي"}
                <ArrowLeft size={18} />
              </button>
            </div>
          </section>
        )}

        {screen === "done" && <Completion answers={answers} onBack={goBack} onDownload={downloadJson} onReset={reset} />}
      </section>
    </main>
  );
}

function SurveyHeader({ answeredCount, progress, onReset }: { answeredCount: number; progress: number; onReset: () => void }) {
  return (
    <header className="top-header">
      <div className="brand-inline">
        <img src={logo} alt="مجمع بسمة النرجس الطبي" className="logo" />
        <div>
          <p className="eyebrow">مجمع بسمة النرجس الطبي</p>
          <h1>استبيان رحلة المريضة</h1>
        </div>
      </div>

      <div className="header-progress">
        <div className="header-numbers">
          <span>{answeredCount} / {questions.length}</span>
          <span>{progress}%</span>
        </div>
        <div className="progress-track" aria-label="نسبة التقدم">
          <div style={{ width: `${progress}%` }} />
        </div>
      </div>

      <button className="ghost-button reset-btn" onClick={onReset} type="button">
        <RotateCcw size={16} /> إعادة
      </button>
    </header>
  );
}

function WelcomeCard({ onStart }: { onStart: () => void }) {
  return (
    <section className="hero-card">
      <div className="hero-logo-wrap">
        <img src={logo} alt="مجمع بسمة النرجس الطبي" className="hero-logo" />
      </div>
      <div className="hero-content">
        <div className="stage-badge"><Sparkles size={16} /> أهلًا وسهلًا بكِ</div>
        <h3>استبيان رحلة المريضة
مجمع بسمة النرجس الطبي - قسم الجلدية والتجميل
</h3>
        <h4>رحلة المريضة سارة - علاج حبوب الوجه</h4>
        <p>
         يهدف هذا الاستبيان إلى رصد تجربة المريضة في كل مرحلة من مراحل رحلتها مع مجمع بسمة النرجس الطبي، بدءاً من لحظة إدراك المشكلة وحتى تحقيق النتيجة والولاء. تُوزَّع الأسئلة على تسع مراحل أساسية، ويُرفق بكل سؤال تبرير يوضح الهدف من طرحه وأهميته في تحسين تجربة المريضة.
        </p>
        <button className="primary-button hero-button" onClick={onStart} type="button">
          بدء الاستبيان <ArrowLeft size={18} />
        </button>
      </div>
    </section>
  );
}

function QuestionBlock({
  question,
  value,
  onSingle,
  onMulti,
}: {
  question: SurveyQuestion;
  value: AnswerValue | undefined;
  onSingle: (value: AnswerValue) => void;
  onMulti: (option: string) => void;
}) {
  return (
    <article className="question-block">
      <div className="question-title-row">
        <span className="question-number">{question.id}</span>
        <div>
          <p className="question-stage">{question.stage}</p>
          <h3>{question.title}</h3>
        </div>
      </div>
      {question.helper && <p className="helper">{question.helper}</p>}
      <QuestionInput question={question} value={value} onSingle={onSingle} onMulti={onMulti} />
    </article>
  );
}

function QuestionInput({
  question,
  value,
  onSingle,
  onMulti,
}: {
  question: SurveyQuestion;
  value: AnswerValue | undefined;
  onSingle: (value: AnswerValue) => void;
  onMulti: (option: string) => void;
}) {
  if (question.type === "rating") {
    return (
      <div className="rating-wrap">
        <div className="scale-labels">
          <span>{question.minLabel}</span>
          <span>{question.maxLabel}</span>
        </div>
        <div className="rating-grid five">
          {[1, 2, 3, 4, 5].map((num) => (
            <button key={num} className={classNames("rating-button", value === num && "selected")} onClick={() => onSingle(num)} type="button">
              {num}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (question.type === "nps") {
    return (
      <div className="rating-wrap">
        <div className="scale-labels">
          <span>{question.minLabel}</span>
          <span>{question.maxLabel}</span>
        </div>
        <div className="rating-grid nps">
          {Array.from({ length: 11 }, (_, i) => i).map((num) => (
            <button key={num} className={classNames("rating-button", value === num && "selected")} onClick={() => onSingle(num)} type="button">
              {num}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (question.type === "text") {
    return (
      <textarea
        className="soft-textarea"
        value={typeof value === "string" ? value : ""}
        onChange={(event) => onSingle(event.target.value)}
        placeholder="اكتبي ملاحظتك هنا..."
        rows={5}
      />
    );
  }

  return (
    <div className="option-grid">
      {question.options?.map((option) => {
        const selected = question.type === "multi" ? Array.isArray(value) && value.includes(option) : value === option;
        return (
          <button
            key={option}
            className={classNames("option-card", selected && "selected")}
            onClick={() => (question.type === "multi" ? onMulti(option) : onSingle(option))}
            type="button"
          >
            <span className="choice-dot">{selected && <Check size={15} />}</span>
            <span>{option}</span>
          </button>
        );
      })}
    </div>
  );
}

function Completion({ answers, onBack, onDownload, onReset }: { answers: Answers; onBack: () => void; onDownload: () => void; onReset: () => void }) {
  const completed = questions.filter((q) => isAnswered(q, answers)).length;
  return (
    <section className="completion-card">
      <div className="heart-circle">
        <Heart size={34} fill="currentColor" />
      </div>
      <p className="eyebrow">شكرًا جزيلًا لمشاركتك</p>
      <h2>مجمع بسمة النرجس الطبي يشكركِ</h2>
      <p>
        تم استلام إجاباتك بنجاح. ملاحظاتك تساهم في تحسين تجربة كل مريضة داخل المجمع، من الحجز والاستقبال
        وحتى العناية والمتابعة بعد الزيارة.
      </p>
      <p className="completion-small">اكتملت {completed} إجابة من أصل {questions.length}.</p>
      
    </section>
  );
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

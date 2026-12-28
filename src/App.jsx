import { useEffect, useRef, useState } from "react";
import Header from "./components/Header.jsx";
import CraestSummary from "./components/CraestSummary.jsx";
import HistoryCard from "./components/HistoryCard.jsx";
import HelpDialog from "./components/HelpDialog.jsx";
import ReleaseNotice from "./components/ReleaseNotice.jsx";
import CourseList from "./components/CourseList.jsx";
import GoalSimulator from "./components/GoalSimulator.jsx";
import Footer from "./components/Footer.jsx";
import FeedbackView from "./components/FeedbackView.jsx";
import InfoView from "./components/InfoView.jsx";
import { createCourse, createExampleCourses } from "./data/courses.js";
import { craest, rankByImpact } from "./utils/calculations.js";
import { loadScenario, saveScenario } from "./utils/storage.js";
import { track, trackOnce } from "./utils/analytics.js";
import { applyTheme, getInitialTheme, getNextTheme, saveTheme } from "./utils/theme.js";
import { hasSeenReleaseNotice, markReleaseNoticeSeen } from "./utils/releaseNotice.js";

export default function App() {
  const [view, setView] = useState("calculator");
  const [helpOpen, setHelpOpen] = useState(false);
  const [theme, setTheme] = useState(getInitialTheme);
  const [showReleaseNotice, setShowReleaseNotice] = useState(() => !hasSeenReleaseNotice());
  const previousViewRef = useRef(view);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [view]);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  function toggleTheme() {
    const nextTheme = getNextTheme(theme);
    saveTheme(nextTheme);
    setTheme(nextTheme);
  }

  function handleOpenHelp() {
    if (view !== "calculator") setView("calculator");
    setHelpOpen(true);
  }

  function dismissReleaseNotice() {
    markReleaseNoticeSeen();
    setShowReleaseNotice(false);
  }

  function openChangelogFromNotice() {
    markReleaseNoticeSeen();
    setShowReleaseNotice(false);
    setView("changelog");
  }

  // Registra solo cambios de vista: el pageview inicial ya lo envía Umami.
  useEffect(() => {
    if (previousViewRef.current === view) return;
    previousViewRef.current = view;
    track("view_changed", { view });
  }, [view]);

  // Inicialización lazy: React llama a loadScenario() una sola vez al montar.
  const [scenario, setScenario] = useState(loadScenario);
  const [saveFailed, setSaveFailed] = useState(false);
  const { courses, history } = scenario;

  // Efecto secundario: cada vez que cambia el escenario, sincronizamos con localStorage.
  useEffect(() => {
    setSaveFailed(!saveScenario(scenario));
  }, [scenario]);

  // Estado derivado: se calcula a partir de los cursos y el historial en cada render.
  const summary = craest(courses, history);
  const ranking = rankByImpact(courses, history);

  // Misma definición de "Completo" que la tarjeta del curso: todos los datos numéricos presentes y válidos.
  const isGradeValue = value => Number.isFinite(value) && value >= 0 && value <= 20;
  const hasStandardizableCourse = courses.some(course => {
    if (course.status === "withdrawn" || course.status === "recognized") return false;
    return Number.isFinite(course.credits) && course.credits >= 0
      && isGradeValue(course.grade) && isGradeValue(course.mean)
      && Number.isFinite(course.sd) && course.sd > 0;
  });
  const scenarioCalculable = summary.value !== null;

  useEffect(() => {
    if (hasStandardizableCourse) trackOnce("course_completed");
  }, [hasStandardizableCourse]);

  useEffect(() => {
    if (scenarioCalculable) trackOnce("scenario_calculable");
  }, [scenarioCalculable]);

  useEffect(() => {
    if (ranking.entries.length > 0) trackOnce("ranking_viewed");
  }, [ranking.entries.length]);

  function toggleHistory(enabled) {
    if (enabled && !history?.enabled) track("history_enabled");
    setScenario(previous => ({
      ...previous,
      history: { ...previous.history, enabled },
    }));
  }

  function updateHistory(field, value) {
    setScenario(previous => ({
      ...previous,
      history: { ...previous.history, [field]: value },
    }));
  }

  function loadExample() {
    if (courses.length !== 0) return;
    const example = createExampleCourses();
    setScenario(previous => ({
      ...previous,
      courses: previous.courses.length === 0 ? example : previous.courses,
    }));
    track("example_loaded");
  }

  // Devuelve el ID para que CourseList pueda llevar el foco al curso recién creado.
  function addCourse(initialValues) {
    const course = createCourse(initialValues);
    setScenario(previous => ({
      ...previous,
      courses: [...previous.courses, course],
    }));
    return course.id;
  }

  function updateCourse(id, field, value) {
    setScenario(previous => ({
      ...previous,
      courses: previous.courses.map(course => {
        if (course.id !== id) return course;
        const next = { ...course, [field]: value };
        // Si el usuario edita μ o σ, deja de ser una referencia sin cambios.
        if ((field === "mean" || field === "sd") && course.statsTerm) {
          next.statsTerm = null;
        }
        return next;
      }),
    }));
  }

  function removeCourse(id) {
    setScenario(previous => ({
      ...previous,
      courses: previous.courses.filter(course => course.id !== id),
    }));
  }

  return (
    <div className="min-h-screen bg-page font-sans text-text-primary">
      <Header onOpenHelp={handleOpenHelp} theme={theme} onToggleTheme={toggleTheme} />
      {view === "calculator" ? (
        <>
          {showReleaseNotice && (
            <ReleaseNotice
              onDismiss={dismissReleaseNotice}
              onOpenChangelog={openChangelogFromNotice}
            />
          )}
          <div role="status" className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            {saveFailed && (
              <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                No se pudieron guardar los datos en este navegador. Puedes seguir usándolos en esta pestaña,
                pero los cambios podrían perderse al recargar o cerrar la página.
              </p>
            )}
          </div>
          <main className="mx-auto max-w-6xl space-y-5 px-4 py-5 sm:px-6 sm:py-6 lg:grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:grid-rows-[auto_auto_1fr] lg:items-start lg:gap-6 lg:space-y-0 lg:px-8">
            <CraestSummary result={summary} history={history} />
            <div className="min-w-0 space-y-5 lg:col-start-1 lg:row-start-1 lg:row-span-3">
              <HistoryCard history={history} hasCourses={courses.length > 0} onToggle={toggleHistory} onChange={updateHistory} />
              <CourseList
                courses={courses}
                ranking={ranking}
                onAdd={addCourse}
                onChange={updateCourse}
                onRemove={removeCourse}
                onLoadExample={loadExample}
              />
            </div>
            <GoalSimulator courses={courses} history={history} summary={summary} />
          </main>
        </>
      ) : view === "feedback" ? (
        <FeedbackView onBack={() => setView("calculator")} />
      ) : (
        <InfoView
          section={view}
          onBack={() => setView("calculator")}
          onOpenFeedback={() => setView("feedback")}
        />
      )}
      <Footer currentView={view} onNavigate={setView} />
      {view === "calculator" && (
        <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
      )}
    </div>
  );
}

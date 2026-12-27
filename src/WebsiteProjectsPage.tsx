/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  LayoutGrid,
  List,
  Search,
  X
} from 'lucide-react';
import type { ProjectCategory, ProjectItemConfig } from './siteConfig';

type ProjectFilter = 'All' | ProjectCategory;
type ViewMode = 'grid' | 'list';

interface WebsiteProjectsPageProps {
  projects: ProjectItemConfig[];
  brandName: string;
  onBackHome: () => void;
  onStartProject: (project?: ProjectItemConfig) => void;
  onOpenBooking: () => void;
}

export default function WebsiteProjectsPage({
  projects,
  brandName,
  onBackHome,
  onStartProject,
  onOpenBooking
}: WebsiteProjectsPageProps) {
  const [filter, setFilter] = useState<ProjectFilter>('All');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [selectedProject, setSelectedProject] = useState<ProjectItemConfig | null>(null);

  useEffect(() => {
    if (!selectedProject) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedProject(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedProject]);

  const counts = useMemo(() => {
    let saas = 0;
    let webApps = 0;
    projects.forEach(p => {
      if (p.category === 'SaaS & OS') saas += 1;
      else webApps += 1;
    });
    return { all: projects.length, saas, webApps };
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter(p => {
      if (filter !== 'All' && p.category !== filter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.tag.toLowerCase().includes(q) ||
        p.outcome.toLowerCase().includes(q) ||
        p.stack.some(s => s.toLowerCase().includes(q))
      );
    });
  }, [projects, filter, search]);

  const filters: { key: ProjectFilter; label: string; count: number }[] = [
    { key: 'All', label: 'All Projects', count: counts.all },
    { key: 'SaaS & OS', label: 'SaaS & OS', count: counts.saas },
    { key: 'Web Apps', label: 'Web Apps', count: counts.webApps }
  ];

  return (
    <div className="animate-view-morph bg-[#fffdf7] text-[#111114]">
      {/* ==================== EDITORIAL PAGE HEADER ==================== */}
      <section className="max-w-[1260px] mx-auto px-5 sm:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16 border-b border-[#ebe6dc]">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs font-medium text-[#66636b] mb-6">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 hover:text-[#ff1717] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Home</span>
          </button>
          <span aria-hidden="true" className="text-[#c8c1b4]">
            /
          </span>
          <span className="text-[#111114] font-semibold">Projects</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-8 space-y-4">
            <h1 className="font-['Space_Grotesk'] font-normal text-4xl sm:text-5xl lg:text-[56px] leading-[1.06] tracking-[-0.03em] text-[#111114]">
              Selected Work &amp;{' '}
              <span className="text-[#ff1717] font-medium">Case Studies</span>
            </h1>
            <p className="text-base sm:text-lg text-[#525059] max-w-[620px] leading-[1.68]">
              Fast, mobile-first web apps, operating systems, and custom platforms built by {brandName} to solve real operational problems and convert visitors into customers.
            </p>
          </div>

          <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-6 pt-2 text-sm">
            <div>
              <div className="font-['Space_Grotesk'] text-3xl font-semibold text-[#111114] tabular-nums leading-none">
                {counts.all}
              </div>
              <div className="text-xs text-[#66636b] mt-1">Live Projects</div>
            </div>
            <div className="border-l border-[#e4ded2] pl-6">
              <div className="font-['Space_Grotesk'] text-3xl font-semibold text-[#ff1717] tabular-nums leading-none">
                {counts.saas}
              </div>
              <div className="text-xs text-[#66636b] mt-1">SaaS &amp; OS</div>
            </div>
            <div className="border-l border-[#e4ded2] pl-6">
              <div className="font-['Space_Grotesk'] text-3xl font-semibold text-[#111114] tabular-nums leading-none">
                {counts.webApps}
              </div>
              <div className="text-xs text-[#66636b] mt-1">Web Apps</div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== FILTER, SEARCH & VIEW TOOLBAR ==================== */}
      <section className="max-w-[1260px] mx-auto px-5 sm:px-8 pt-8 pb-2">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {filters.map(item => (
              <button
                key={item.key}
                type="button"
                onClick={() => setFilter(item.key)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-all cursor-pointer tabular-nums ${
                  filter === item.key
                    ? 'bg-[#ff1717] border-[#ff1717] text-white shadow-[0_8px_20px_rgba(255,23,23,0.2)]'
                    : 'bg-white border-[#dfd9ce] text-[#3c3b42] hover:border-[#ff1717]/60 hover:text-[#111114]'
                }`}
              >
                {item.label} <span className="opacity-75">({item.count})</span>
              </button>
            ))}
          </div>

          {/* Search & Layout Toggle */}
          <div className="flex items-center gap-2.5">
            <div className="relative flex-1 sm:flex-none sm:w-64">
              <Search className="pointer-events-none w-4 h-4 text-[#8c877d] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search projects or stack..."
                aria-label="Search projects"
                className="w-full pl-10 pr-3.5 py-2 rounded-full bg-white border border-[#dfd9ce] focus:border-[#ff1717] focus:outline-none text-xs sm:text-sm text-[#111114] placeholder:text-[#969188]"
              />
            </div>

            <div
              role="group"
              aria-label="Project layout view"
              className="inline-flex items-center rounded-full bg-white border border-[#dfd9ce] p-0.5 shrink-0"
            >
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Grid view"
                aria-pressed={viewMode === 'grid'}
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-[#111114] text-white'
                    : 'text-[#66636b] hover:text-[#111114]'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label="List view"
                aria-pressed={viewMode === 'list'}
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-[#111114] text-white'
                    : 'text-[#66636b] hover:text-[#111114]'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== PROJECTS SHOWCASE ==================== */}
      <section className="max-w-[1260px] mx-auto px-5 sm:px-8 py-10 pb-20">
        {filteredProjects.length === 0 ? (
          <div className="rounded-3xl bg-white border border-[#e8e4dc] py-16 px-6 text-center space-y-3">
            <h2 className="font-['Space_Grotesk'] text-xl font-semibold text-[#111114]">
              No matching projects found
            </h2>
            <p className="text-sm text-[#5a5861] max-w-sm mx-auto">
              Try clearing your search or switching back to all project categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setFilter('All');
                setSearch('');
              }}
              className="mt-2 px-5 py-2.5 rounded-full bg-[#111114] hover:bg-[#ff1717] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
            {filteredProjects.map((project, idx) => {
              const isLeadCard = filter === 'All' && !search.trim() && idx === 0;
              return (
                <article
                  key={project.title}
                  className={`group bg-white border border-[#e8e4dc] hover:border-[#ff1717]/45 rounded-3xl overflow-hidden flex flex-col transition-all duration-200 hover:shadow-[0_20px_48px_rgba(17,17,20,0.07)] ${
                    isLeadCard ? 'md:col-span-2 md:grid md:grid-cols-12' : ''
                  }`}
                >
                  {/* Browser-Framed Preview */}
                  <button
                    type="button"
                    onClick={() => setSelectedProject(project)}
                    aria-label={`Read ${project.title} case study`}
                    className={`relative block bg-[#f6f3ec] overflow-hidden text-left cursor-pointer border-[#ece7dd] ${
                      isLeadCard
                        ? 'md:col-span-7 border-b md:border-b-0 md:border-r flex flex-col'
                        : 'border-b'
                    }`}
                  >
                    <div className="h-9 px-4 bg-[#f3efe7] border-b border-[#e5dfd3] flex items-center justify-between gap-2 w-full">
                      <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#d7d0c2]" />
                        <span className="w-2.5 h-2.5 rounded-full bg-[#d7d0c2]" />
                        <span className="w-2.5 h-2.5 rounded-full bg-[#d7d0c2]" />
                      </div>
                      <span className="text-[11px] font-medium text-[#66636b] truncate">
                        {project.domain}
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-[#737079] group-hover:text-[#ff1717] transition-colors" />
                    </div>
                    <div
                      className={`relative w-full overflow-hidden bg-[#eae6dc] ${
                        isLeadCard
                          ? 'aspect-[16/10] md:flex-1 md:aspect-auto md:min-h-[340px]'
                          : 'aspect-[16/10]'
                      }`}
                    >
                      {project.image?.trim() ? (
                        <img
                          src={project.image.trim()}
                          alt={project.imageAlt}
                          loading={idx < 2 ? 'eager' : 'lazy'}
                          className="w-full h-full object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                        />
                      ) : null}
                    </div>
                  </button>

                  {/* Body */}
                  <div
                    className={`p-6 flex-1 flex flex-col justify-between gap-6 ${
                      isLeadCard ? 'md:col-span-5 md:p-8' : ''
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#ff1717]">
                          {project.tag}
                        </span>
                        <span className="text-[11px] font-medium text-[#525059]">
                          {project.outcome}
                        </span>
                      </div>

                      <h2
                        className={`font-['Space_Grotesk'] font-semibold text-[#111114] group-hover:text-[#ff1717] transition-colors cursor-pointer ${
                          isLeadCard ? 'text-2xl sm:text-[30px] leading-tight' : 'text-xl sm:text-2xl'
                        }`}
                        onClick={() => setSelectedProject(project)}
                      >
                        {project.title}
                      </h2>

                      <p className="text-sm text-[#525059] leading-[1.7]">{project.summary}</p>
                    </div>

                    <div className="space-y-4 pt-4 border-t border-[#efeae0]">
                      <div className="flex flex-wrap gap-2">
                        {project.stack.map(tech => (
                          <span
                            key={tech}
                            className="text-[11px] font-medium text-[#3c3b42] bg-[#f5f2eb] border border-[#e7e1d5] px-2.5 py-1 rounded-md"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedProject(project)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#111114] hover:bg-[#ff1717] text-white text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <span>Case Study</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onStartProject(project)}
                            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-[#fff1f1] hover:bg-[#ff1717] text-[#ff1717] hover:text-white border border-[#ff1717]/20 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <span>Build similar</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <a
                          href={project.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#525059] hover:text-[#ff1717] transition-colors"
                        >
                          <span>Live Site</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredProjects.map((project, idx) => (
              <article
                key={project.title}
                className="group rounded-2xl bg-white border border-[#e8e4dc] hover:border-[#ff1717]/45 overflow-hidden grid grid-cols-1 md:grid-cols-12 transition-all hover:shadow-[0_14px_34px_rgba(17,17,20,0.06)]"
              >
                <button
                  type="button"
                  onClick={() => setSelectedProject(project)}
                  className="md:col-span-4 aspect-[16/10] md:aspect-auto bg-[#eae6dc] overflow-hidden cursor-pointer border-b md:border-b-0 md:border-r border-[#ece7dd]"
                >
                  {project.image?.trim() ? (
                    <img
                      src={project.image.trim()}
                      alt={project.imageAlt}
                      loading="lazy"
                      className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  ) : null}
                </button>
                <div className="md:col-span-8 p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#ff1717]">
                        {String(idx + 1).padStart(2, '0')} · {project.tag}
                      </span>
                      <span className="text-xs text-[#66636b]">{project.category}</span>
                    </div>
                    <h2
                      onClick={() => setSelectedProject(project)}
                      className="font-['Space_Grotesk'] text-2xl font-semibold text-[#111114] group-hover:text-[#ff1717] transition-colors cursor-pointer"
                    >
                      {project.title}
                    </h2>
                    <p className="text-sm text-[#525059] leading-[1.68]">{project.summary}</p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#efeae0]">
                    <div className="flex flex-wrap gap-1.5">
                      {project.stack.map(tech => (
                        <span
                          key={tech}
                          className="text-[11px] font-medium text-[#3c3b42] bg-[#f5f2eb] border border-[#e7e1d5] px-2 py-0.5 rounded-md"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => setSelectedProject(project)}
                        className="text-xs font-semibold text-[#111114] hover:text-[#ff1717] cursor-pointer"
                      >
                        Case Study
                      </button>
                      <button
                        type="button"
                        onClick={() => onStartProject(project)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#fff1f1] hover:bg-[#ff1717] text-[#ff1717] hover:text-white border border-[#ff1717]/20 text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <span>Build similar</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                      <a
                        href={project.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-[#111114] hover:bg-[#ff1717] text-white text-xs font-semibold transition-colors"
                      >
                        <span>Live Site</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* ==================== BOTTOM CTA BAND ==================== */}
      <section className="max-w-[1260px] mx-auto px-5 sm:px-8 pb-20">
        <div className="rounded-3xl bg-[#111114] text-white p-8 sm:p-12 relative overflow-hidden flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-20 w-72 h-72 rounded-full bg-[#ff1717]/25 blur-3xl"
          />
          <div className="relative z-10 space-y-2.5 max-w-xl">
            <h2 className="font-['Space_Grotesk'] text-3xl sm:text-4xl font-semibold tracking-tight text-white">
              Let&apos;s build your next standout product.
            </h2>
            <p className="text-sm sm:text-base text-[#b8b8c2] leading-relaxed">
              Share your goals and timeline to get a clear plan, realistic estimate, and practical technical roadmap.
            </p>
          </div>
          <div className="relative z-10 flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onStartProject()}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#ff1717] hover:bg-[#dc1212] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <span>Get a Free Quote</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenBooking}
              className="inline-flex items-center justify-center px-6 py-3.5 rounded-full border border-white/25 hover:border-white text-white text-sm font-medium transition-colors cursor-pointer"
            >
              Book a Strategy Call
            </button>
          </div>
        </div>
      </section>

      {/* ==================== CASE STUDY DETAIL MODAL ==================== */}
      {selectedProject && (
        <div
          className="modal-backdrop-in fixed inset-0 z-[70] bg-black/65 backdrop-blur-sm p-4 flex items-center justify-center overflow-y-auto"
          onClick={() => setSelectedProject(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="case-study-title"
            onClick={e => e.stopPropagation()}
            className="modal-panel-in relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[#fffdf7] text-[#111114] border border-[#e8e4dc] shadow-[0_32px_90px_rgba(0,0,0,0.45)]"
          >
            <div className="sticky top-0 z-20 flex items-center justify-between gap-4 px-6 py-4 bg-[#fffdf7]/95 backdrop-blur-md border-b border-[#ebe6dc]">
              <div className="min-w-0">
                <div className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#ff1717] truncate">
                  {selectedProject.category} · {selectedProject.tag}
                </div>
                <div className="text-xs text-[#66636b] truncate">{selectedProject.domain}</div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                aria-label="Close case study"
                className="w-9 h-9 rounded-full bg-[#f4f1ea] hover:bg-[#e8e2d6] text-[#111114] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              {/* Preview Frame */}
              <div className="rounded-2xl overflow-hidden border border-[#e8e4dc] bg-[#f3efe7]">
                <div className="h-8 px-3.5 bg-[#f3efe7] border-b border-[#e5dfd3] flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#d7d0c2]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#d7d0c2]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#d7d0c2]" />
                  <span className="ml-2 text-[11px] text-[#66636b] truncate">
                    {selectedProject.domain}
                  </span>
                </div>
                <div className="aspect-[16/9] bg-[#eae6dc] overflow-hidden">
                  {selectedProject.image?.trim() ? (
                    <img
                      src={selectedProject.image.trim()}
                      alt={selectedProject.imageAlt}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : null}
                </div>
              </div>

              {/* Title + Summary */}
              <div className="space-y-3">
                <h2
                  id="case-study-title"
                  className="font-['Space_Grotesk'] text-3xl font-semibold tracking-tight text-[#111114]"
                >
                  {selectedProject.title}
                </h2>
                <p className="text-sm font-medium text-[#525059]">
                  {selectedProject.outcome}
                </p>
                <p className="text-sm sm:text-base text-[#3c3b42] leading-[1.72]">
                  {selectedProject.summary}
                </p>
              </div>

              {/* Deliverables & Stack */}
              <div className="rounded-2xl bg-white border border-[#e8e4dc] p-5 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#66636b]">
                  Key Capabilities &amp; Stack
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {selectedProject.stack.map(tech => (
                    <div key={tech} className="flex items-center gap-2 text-sm text-[#111114]">
                      <CheckCircle2 className="w-4 h-4 text-[#ff1717] shrink-0" />
                      <span>{tech}</span>
                    </div>
                  ))}
                  <div className="flex items-center gap-2 text-sm text-[#111114]">
                    <CheckCircle2 className="w-4 h-4 text-[#ff1717] shrink-0" />
                    <span>Responsive mobile &amp; desktop layout</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#ebe6dc]">
                <a
                  href={selectedProject.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#ff1717] hover:bg-[#dc1212] text-white text-sm font-semibold transition-colors"
                >
                  <span>Visit Live Website</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    const projectToCopy = selectedProject;
                    setSelectedProject(null);
                    onStartProject(projectToCopy);
                  }}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-[#111114]/25 hover:border-[#ff1717] hover:text-[#ff1717] text-[#111114] text-sm font-semibold transition-colors cursor-pointer"
                >
                  <span>Build something similar</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  Heading2,
  Image as ImageIcon,
  List,
  Lock,
  LogOut,
  Mail,
  Moon,
  PenSquare,
  Plus,
  Quote,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Upload,
  Bold,
} from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Input, Label } from "@/components/ui/input";
import { ArticleBody } from "@/components/blog/article-body";
import { useTheme } from "@/components/theme-provider";
import { formatDate } from "@/lib/utils";
import type { BlogArticle, BlogStatus } from "@/lib/blog/repository";

const CATEGORIES = [
  "Notícias",
  "Estratégia",
  "GovTech",
  "FinTech",
  "Mobilidade",
  "Educação",
  "Saúde",
  "IA & Clima",
  "Comunicados",
];

interface AdminUser {
  email: string;
  name: string;
  role: string;
}

function slugPreview(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const maxW = 1200;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = () => reject(new Error("Não foi possível ler a imagem."));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error("Erro ao carregar arquivo."));
    reader.readAsDataURL(file);
  });
}

export default function AdminBlogPage() {
  const { theme, toggleTheme } = useTheme();
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Login form
  const [loginEmail, setLoginEmail] = useState("admin@gwdigitalcompany.com");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  // CMS State
  const [tab, setTab] = useState<"posts" | "editor" | "seo">("posts");
  const [posts, setPosts] = useState<BlogArticle[]>([]);
  const [storageMode, setStorageMode] = useState<string>("database");
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | BlogStatus>("ALL");
  const [notice, setNotice] = useState<{ tone: "success" | "danger"; msg: string } | null>(null);

  // Editor State
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [editorMode, setEditorMode] = useState<"write" | "preview">("write");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("Notícias");
  const [tagsText, setTagsText] = useState("Guiné-Bissau, GWDC, Inovação");
  const [coverImage, setCoverImage] = useState("");
  const [authorName, setAuthorName] = useState("Redação GW Digital Company");
  const [authorRole, setAuthorRole] = useState("Comunicação Institucional");
  const [status, setStatus] = useState<BlogStatus>("PUBLISHED");
  const [featured, setFeatured] = useState(false);
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const fetchPosts = useCallback(async () => {
    setLoadingPosts(true);
    try {
      const res = await fetch("/api/v1/blog/posts?all=1", { credentials: "include" });
      const data = (await res.json()) as { posts?: BlogArticle[]; storage?: string };
      if (res.ok && Array.isArray(data.posts)) {
        setPosts(data.posts);
        if (data.storage) setStorageMode(data.storage);
      }
    } finally {
      setLoadingPosts(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/v1/blog/auth/me", { credentials: "include" });
        if (res.ok) {
          const data = (await res.json()) as { user?: AdminUser };
          if (data.user) {
            setAdmin(data.user);
            await fetchPosts();
          }
        }
      } finally {
        setCheckingAuth(false);
      }
    })();
  }, [fetchPosts]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError(null);
    try {
      const res = await fetch("/api/v1/blog/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = (await res.json()) as { user?: AdminUser; error?: { message?: string } };
      if (!res.ok || !data.user) {
        setLoginError(data.error?.message || "Credenciais inválidas.");
        setLoggingIn(false);
        return;
      }
      setAdmin(data.user);
      setAuthorName(data.user.name);
      await fetchPosts();
    } catch {
      setLoginError("Erro de conexão com o servidor.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/v1/blog/auth/logout", { method: "POST", credentials: "include" });
    setAdmin(null);
    setLoginPassword("");
  }

  function resetEditor() {
    setEditingSlug(null);
    setTitle("");
    setSlug("");
    setExcerpt("");
    setContent("");
    setCategory("Notícias");
    setTagsText("Guiné-Bissau, GWDC, Inovação");
    setCoverImage("");
    setAuthorName(admin?.name || "Redação GW Digital Company");
    setAuthorRole("Comunicação Institucional");
    setStatus("PUBLISHED");
    setFeatured(false);
    setSeoTitle("");
    setSeoDescription("");
    setEditorMode("write");
  }

  function openNewPost() {
    resetEditor();
    setTab("editor");
  }

  function openEditPost(post: BlogArticle) {
    setEditingSlug(post.slug);
    setTitle(post.title);
    setSlug(post.slug);
    setExcerpt(post.excerpt);
    setContent(post.content);
    setCategory(post.category);
    setTagsText(post.tags.join(", "));
    setCoverImage(post.coverImage || "");
    setAuthorName(post.authorName);
    setAuthorRole(post.authorRole);
    setStatus(post.status);
    setFeatured(post.featured);
    setSeoTitle(post.seoTitle || "");
    setSeoDescription(post.seoDescription || "");
    setEditorMode("write");
    setTab("editor");
  }

  function insertFormatting(snippet: string) {
    const el = textareaRef.current;
    if (!el) {
      setContent((prev) => `${prev}\n${snippet}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const next = content.slice(0, start) + snippet + content.slice(end);
    setContent(next);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + snippet.length, start + snippet.length);
    }, 0);
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setCoverImage(dataUrl);
    } catch {
      setNotice({ tone: "danger", msg: "Não foi possível processar a imagem selecionada." });
    }
  }

  async function handleSavePost(e: React.FormEvent, overrideStatus?: BlogStatus) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);

    const targetStatus = overrideStatus ?? status;
    const payload = {
      title,
      slug: slug.trim() || slugPreview(title),
      newSlug: editingSlug ? slug.trim() || editingSlug : undefined,
      excerpt,
      content,
      category,
      tags: tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      coverImage: coverImage.trim() || null,
      authorName,
      authorRole,
      status: targetStatus,
      featured,
      seoTitle: seoTitle.trim() || title.trim(),
      seoDescription: seoDescription.trim() || excerpt.trim(),
    };

    try {
      const url = editingSlug
        ? `/api/v1/blog/posts/${encodeURIComponent(editingSlug)}`
        : "/api/v1/blog/posts";
      const res = await fetch(url, {
        method: editingSlug ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { post?: BlogArticle; error?: { message?: string } };

      if (!res.ok || !data.post) {
        setNotice({ tone: "danger", msg: data.error?.message || "Erro ao salvar a notícia." });
        return;
      }

      await fetchPosts();
      setNotice({
        tone: "success",
        msg:
          targetStatus === "PUBLISHED"
            ? `Notícia "${data.post.title}" publicada com sucesso! Já está ao vivo em /blog/${data.post.slug} e no /sitemap.xml.`
            : `Rascunho "${data.post.title}" salvo com sucesso.`,
      });
      setTab("posts");
      resetEditor();
    } catch {
      setNotice({ tone: "danger", msg: "Erro de comunicação ao salvar notícia." });
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickToggleStatus(post: BlogArticle) {
    const nextStatus: BlogStatus = post.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    const res = await fetch(`/api/v1/blog/posts/${encodeURIComponent(post.slug)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      await fetchPosts();
      setNotice({
        tone: "success",
        msg: `Status de "${post.title}" alterado para ${nextStatus === "PUBLISHED" ? "Publicada" : "Rascunho"}.`,
      });
    }
  }

  async function handleToggleFeatured(post: BlogArticle) {
    const res = await fetch(`/api/v1/blog/posts/${encodeURIComponent(post.slug)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ featured: !post.featured }),
    });
    if (res.ok) {
      await fetchPosts();
      setNotice({ tone: "success", msg: `Destaque atualizado para "${post.title}".` });
    }
  }

  async function handleDelete(post: BlogArticle) {
    if (!window.confirm(`Deseja realmente excluir a notícia "${post.title}"?`)) return;
    const res = await fetch(`/api/v1/blog/posts/${encodeURIComponent(post.slug)}`, {
      method: "DELETE",
      credentials: "include",
    });
    if (res.ok) {
      await fetchPosts();
      setNotice({ tone: "success", msg: `Notícia "${post.title}" removida.` });
    }
  }

  const filteredPosts = useMemo(() => {
    return posts.filter((p) => {
      const matchStatus = statusFilter === "ALL" || p.status === statusFilter;
      const q = search.toLowerCase();
      const matchSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.authorName.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [posts, statusFilter, search]);

  const stats = useMemo(() => {
    const published = posts.filter((p) => p.status === "PUBLISHED").length;
    const drafts = posts.filter((p) => p.status === "DRAFT").length;
    const totalViews = posts.reduce((acc, p) => acc + (p.views || 0), 0);
    return { total: posts.length, published, drafts, totalViews };
  }, [posts]);

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-surface-alt p-6">
        <Logo />
        <p className="text-sm text-ink-muted">Carregando Painel Editorial GWDC…</p>
      </div>
    );
  }

  // Tela de Login Administrativo
  if (!admin) {
    return (
      <main className="grid min-h-screen lg:grid-cols-2">
        <section className="hidden flex-col justify-between bg-gradient-to-br from-navy-950 via-navy-900 to-brand-900 p-12 text-white lg:flex">
          <Link href="/">
            <Logo variant="dark" />
          </Link>
          <div className="max-w-md space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-brand-300">
              <PenSquare className="size-3.5" /> CMS Editorial & SEO GWDC
            </span>
            <h1 className="font-display text-3xl leading-tight font-bold">
              Painel Administrativo de Notícias & Motores de Busca
            </h1>
            <p className="text-sm leading-relaxed text-navy-100">
              Publique notícias oficiais no blog da GW Digital Company, faça upload de imagens de capa, otimize meta
              tags para o Google e acompanhe o sitemap XML atualizado automaticamente.
            </p>
          </div>
          <p className="text-xs text-navy-300">© {new Date().getFullYear()} GW Digital Company · Bissau, Guiné-Bissau</p>
        </section>

        <section className="flex items-center justify-center bg-surface p-6">
          <div className="w-full max-w-md space-y-6">
            <div className="lg:hidden">
              <Logo full />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-ink">Entrar no Painel do Blog</h2>
              <p className="mt-1 text-sm text-ink-muted">
                Acesso exclusivo da equipe administrativa e comunicação da GWDC.
              </p>
            </div>

            {loginError && (
              <Alert tone="danger" title="Acesso negado">
                {loginError}
              </Alert>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <Label>E-mail Administrativo</Label>
                <div className="relative">
                  <Mail className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-faint" />
                  <Input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>
              <div>
                <Label>Senha</Label>
                <div className="relative">
                  <Lock className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-faint" />
                  <Input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-border bg-surface-alt p-3.5 text-xs text-ink-muted">
                Acesso padrão inicial:{" "}
                <code className="font-mono font-semibold text-ink">admin@gwdigitalcompany.com</code> ·{" "}
                <code className="font-mono font-semibold text-ink">Admin@2026</code>
                <button
                  type="button"
                  onClick={() => {
                    setLoginEmail("admin@gwdigitalcompany.com");
                    setLoginPassword("Admin@2026");
                  }}
                  className="mt-1.5 block cursor-pointer font-semibold text-brand-600 hover:underline dark:text-brand-300"
                >
                  Preencher acesso administrativo
                </button>
              </div>

              <Button type="submit" size="lg" loading={loggingIn} className="w-full">
                Entrar no Painel Editorial
              </Button>
            </form>

            <p className="text-center text-xs text-ink-faint">
              <Link href="/blog" className="font-medium text-brand-600 hover:underline dark:text-brand-300">
                ← Voltar ao Blog público
              </Link>
            </p>
          </div>
        </section>
      </main>
    );
  }

  const effectiveSeoTitle = seoTitle.trim() || title.trim() || "Título da Notícia | GW Digital Company";
  const effectiveSeoDesc =
    seoDescription.trim() ||
    excerpt.trim() ||
    "Resumo otimizado da notícia que aparecerá nos resultados do Google e Bing.";
  const effectiveSlug = slug.trim() || slugPreview(title) || "nova-noticia-gwdc";

  return (
    <div className="min-h-screen bg-surface-alt text-ink">
      {/* Topbar */}
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/">
              <Logo compact />
            </Link>
            <div>
              <h1 className="font-display text-sm font-bold text-ink sm:text-base">
                Painel Administrativo — Blog & SEO
              </h1>
              <p className="hidden text-[11px] text-ink-muted sm:block">
                {admin.name} · Armazenamento:{" "}
                <span className="font-semibold text-emerald-600">
                  {storageMode === "database" ? "Banco MariaDB/MySQL" : "Persistência Local Ativa"}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/blog"
              target="_blank"
              className="hidden items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-ink hover:bg-surface-strong sm:inline-flex"
            >
              <ExternalLink className="size-3.5" /> Ver Blog
            </Link>
            <Button size="sm" onClick={openNewPost}>
              <Plus className="size-4" /> Nova Notícia
            </Button>
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-lg border border-border p-2 text-ink-muted hover:text-ink"
              title="Alternar tema"
            >
              {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-border p-2 text-ink-muted hover:text-danger"
              title="Sair"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {notice && (
          <Alert tone={notice.tone} title={notice.tone === "success" ? "Sucesso" : "Atenção"}>
            {notice.msg}
          </Alert>
        )}

        {/* KPIs */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="p-4">
            <p className="text-xs text-ink-muted">Total de Notícias</p>
            <p className="mt-1 font-display text-2xl font-bold text-ink">{stats.total}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-ink-muted">Publicadas no Site</p>
            <p className="mt-1 font-display text-2xl font-bold text-emerald-600">{stats.published}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-ink-muted">Rascunhos</p>
            <p className="mt-1 font-display text-2xl font-bold text-amber-600">{stats.drafts}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-ink-muted">Leituras Totais</p>
            <p className="mt-1 font-display text-2xl font-bold text-brand-600">{stats.totalViews.toLocaleString()}</p>
          </Card>
        </div>

        {/* Navegação de Abas */}
        <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
          {[
            { id: "posts", label: `Notícias & Artigos (${posts.length})`, icon: FileText },
            { id: "editor", label: editingSlug ? "Editando Notícia" : "Escrever Nova Notícia", icon: PenSquare },
            { id: "seo", label: "SEO & Motores de Busca (Google / Bing)", icon: Globe },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-brand-600 text-white shadow-xs"
                    : "border border-border bg-surface text-ink-muted hover:text-ink"
                }`}
              >
                <Icon className="size-4" /> {item.label}
              </button>
            );
          })}
        </div>

        {/* ABA 1: LISTA DE NOTÍCIAS */}
        {tab === "posts" && (
          <div className="space-y-4">
            <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="relative min-w-[220px] flex-1">
                <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-faint" />
                <input
                  type="text"
                  placeholder="Buscar por título, categoria ou autor..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-lg border border-border bg-surface py-2 pr-3 pl-9 text-xs text-ink focus:border-brand-500 focus:outline-hidden"
                />
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as "ALL" | BlogStatus)}
                  className="rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                >
                  <option value="ALL">Todos os status</option>
                  <option value="PUBLISHED">Publicadas</option>
                  <option value="DRAFT">Rascunhos</option>
                  <option value="ARCHIVED">Arquivadas</option>
                </select>
                <Button variant="outline" size="sm" onClick={fetchPosts} loading={loadingPosts}>
                  <RefreshCw className="size-3.5" /> Atualizar
                </Button>
              </div>
            </Card>

            <div className="grid gap-4">
              {filteredPosts.map((post) => (
                <Card key={post.id} className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 items-start gap-4">
                    {post.coverImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={post.coverImage}
                        alt={post.title}
                        className="hidden h-20 w-32 shrink-0 rounded-xl border border-border object-cover sm:block"
                      />
                    ) : (
                      <div className="hidden h-20 w-32 shrink-0 place-items-center rounded-xl border border-border bg-surface-alt text-ink-faint sm:grid">
                        <ImageIcon className="size-6" />
                      </div>
                    )}

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone={post.status === "PUBLISHED" ? "success" : "warning"} className="text-[10px]">
                          {post.status === "PUBLISHED" ? "PUBLICADA" : post.status === "DRAFT" ? "RASCUNHO" : "ARQUIVADA"}
                        </Badge>
                        <Badge tone="navy" className="text-[10px]">
                          {post.category}
                        </Badge>
                        {post.featured && (
                          <Badge tone="brand" className="text-[10px]">
                            ★ Destaque
                          </Badge>
                        )}
                      </div>
                      <h3 className="truncate font-display text-sm font-bold text-ink sm:text-base">{post.title}</h3>
                      <p className="line-clamp-1 text-xs text-ink-muted">{post.excerpt}</p>
                      <p className="flex flex-wrap items-center gap-3 text-[11px] text-ink-faint">
                        <span>{post.authorName}</span>
                        <span>{formatDate(post.publishedAt)}</span>
                        <span className="inline-flex items-center gap-1">
                          <Eye className="size-3" /> {post.views} leituras
                        </span>
                        <code className="font-mono text-[10px]">/blog/{post.slug}</code>
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    <Button size="sm" variant="outline" onClick={() => openEditPost(post)} className="text-xs">
                      <PenSquare className="size-3.5" /> Editar
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleQuickToggleStatus(post)}
                      className="text-xs"
                    >
                      {post.status === "PUBLISHED" ? "Pausar" : "Publicar"}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleToggleFeatured(post)}
                      title="Fixar como destaque principal"
                    >
                      <Star className={`size-4 ${post.featured ? "fill-amber-400 text-amber-500" : "text-ink-faint"}`} />
                    </Button>
                    {post.status === "PUBLISHED" && (
                      <Link
                        href={`/blog/${post.slug}`}
                        target="_blank"
                        className="rounded-lg border border-border p-2 text-ink-muted hover:text-brand-600"
                        title="Abrir notícia no site"
                      >
                        <ExternalLink className="size-3.5" />
                      </Link>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDelete(post)}
                      className="text-danger hover:bg-danger/10"
                      title="Excluir notícia"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* ABA 2: EDITOR DE NOTÍCIAS */}
        {tab === "editor" && (
          <form onSubmit={(e) => handleSavePost(e)} className="grid gap-6 lg:grid-cols-12">
            {/* Coluna Principal do Editor */}
            <Card className="space-y-4 p-6 lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <h2 className="font-display text-base font-bold text-ink">
                  {editingSlug ? `Editando: ${editingSlug}` : "Nova Notícia / Artigo do Blog"}
                </h2>
                <div className="flex items-center gap-1 rounded-lg border border-border bg-surface-alt p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setEditorMode("write")}
                    className={`cursor-pointer rounded-md px-3 py-1 font-semibold ${
                      editorMode === "write" ? "bg-surface text-ink shadow-xs" : "text-ink-muted"
                    }`}
                  >
                    Escrever
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorMode("preview")}
                    className={`cursor-pointer rounded-md px-3 py-1 font-semibold ${
                      editorMode === "preview" ? "bg-surface text-ink shadow-xs" : "text-ink-muted"
                    }`}
                  >
                    Pré-visualizar
                  </button>
                </div>
              </div>

              {editorMode === "write" ? (
                <>
                  <div>
                    <Label>Título da Notícia *</Label>
                    <Input
                      required
                      placeholder="Ex: GW Digital Company lança plataforma transportes.gwdigitalcompany.com"
                      value={title}
                      onChange={(e) => {
                        setTitle(e.target.value);
                        if (!editingSlug) setSlug(slugPreview(e.target.value));
                      }}
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <Label>URL Amigável (Slug SEO)</Label>
                      <Input
                        value={slug}
                        onChange={(e) => setSlug(slugPreview(e.target.value))}
                        placeholder="lancamento-gw-transport"
                        className="font-mono text-xs"
                      />
                    </div>
                    <div>
                      <Label>Categoria</Label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <Label>Resumo / Chamada (aparece na capa do blog e no Google) *</Label>
                    <textarea
                      required
                      rows={2}
                      placeholder="Escreva um resumo claro em 1 ou 2 frases..."
                      value={excerpt}
                      onChange={(e) => setExcerpt(e.target.value)}
                      className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-hidden"
                    />
                  </div>

                  {/* Barra de Formatação + Conteúdo */}
                  <div>
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                      <Label>Conteúdo Completo da Notícia *</Label>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => insertFormatting("\n\n## Subtítulo da Seção\n\n")}
                          className="inline-flex cursor-pointer items-center gap-1 rounded border border-border bg-surface-alt px-2 py-1 text-[11px] font-medium text-ink hover:bg-surface-strong"
                          title="Inserir Subtítulo"
                        >
                          <Heading2 className="size-3.5" /> Subtítulo
                        </button>
                        <button
                          type="button"
                          onClick={() => insertFormatting("**texto em destaque**")}
                          className="inline-flex cursor-pointer items-center gap-1 rounded border border-border bg-surface-alt px-2 py-1 text-[11px] font-medium text-ink hover:bg-surface-strong"
                          title="Negrito"
                        >
                          <Bold className="size-3.5" /> Negrito
                        </button>
                        <button
                          type="button"
                          onClick={() => insertFormatting("\n\n- Primeiro ponto\n- Segundo ponto\n\n")}
                          className="inline-flex cursor-pointer items-center gap-1 rounded border border-border bg-surface-alt px-2 py-1 text-[11px] font-medium text-ink hover:bg-surface-strong"
                          title="Lista"
                        >
                          <List className="size-3.5" /> Lista
                        </button>
                        <button
                          type="button"
                          onClick={() => insertFormatting('\n\n> "Declaração institucional da GWDC."\n\n')}
                          className="inline-flex cursor-pointer items-center gap-1 rounded border border-border bg-surface-alt px-2 py-1 text-[11px] font-medium text-ink hover:bg-surface-strong"
                          title="Citação"
                        >
                          <Quote className="size-3.5" /> Citação
                        </button>
                      </div>
                    </div>

                    <textarea
                      ref={textareaRef}
                      required
                      rows={14}
                      placeholder={"Escreva o texto da notícia aqui...\n\nUse ## para criar subtítulos e separe parágrafos com uma linha em branco."}
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      className="w-full rounded-xl border border-border bg-surface p-3.5 font-sans text-sm leading-relaxed text-ink focus:border-brand-500 focus:outline-hidden"
                    />
                  </div>
                </>
              ) : (
                <div className="space-y-5 py-2">
                  <Badge tone="brand">{category}</Badge>
                  <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
                    {title || "Título da notícia"}
                  </h1>
                  <p className="text-sm text-ink-muted">{excerpt || "Resumo da notícia..."}</p>
                  {coverImage && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={coverImage} alt="Capa" className="max-h-72 w-full rounded-xl border border-border object-cover" />
                  )}
                  <div className="border-t border-border pt-4">
                    <ArticleBody content={content || "Comece a escrever para visualizar a notícia formatada."} />
                  </div>
                </div>
              )}
            </Card>

            {/* Coluna Lateral: Publicação, Imagem de Capa e SEO */}
            <div className="space-y-4 lg:col-span-4">
              <Card className="space-y-3.5 p-5">
                <h3 className="font-display text-sm font-bold text-ink">Publicação & Autor</h3>

                <div>
                  <Label>Status</Label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as BlogStatus)}
                    className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                  >
                    <option value="PUBLISHED">Publicada (Visível no site e Google)</option>
                    <option value="DRAFT">Rascunho (Apenas no Admin)</option>
                    <option value="ARCHIVED">Arquivada</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <Label>Autor</Label>
                    <Input value={authorName} onChange={(e) => setAuthorName(e.target.value)} className="text-xs" />
                  </div>
                  <div>
                    <Label>Cargo / Unidade</Label>
                    <Input value={authorRole} onChange={(e) => setAuthorRole(e.target.value)} className="text-xs" />
                  </div>
                </div>

                <div>
                  <Label>Tags SEO (separadas por vírgula)</Label>
                  <Input value={tagsText} onChange={(e) => setTagsText(e.target.value)} className="text-xs" />
                </div>

                <label className="flex items-center gap-2 rounded-lg border border-border bg-surface-alt p-2.5 text-xs font-medium text-ink">
                  <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
                  Destacar no topo da página do Blog
                </label>

                <div className="flex flex-col gap-2 pt-2">
                  <Button
                    type="button"
                    loading={saving}
                    onClick={(e) => handleSavePost(e, "PUBLISHED")}
                    className="w-full"
                  >
                    <Save className="size-4" /> {editingSlug ? "Atualizar & Publicar" : "Publicar Notícia Agora"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    loading={saving}
                    onClick={(e) => handleSavePost(e, "DRAFT")}
                    className="w-full text-xs"
                  >
                    Salvar como Rascunho
                  </Button>
                </div>
              </Card>

              {/* Imagem de Capa */}
              <Card className="space-y-3 p-5">
                <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-ink">
                  <ImageIcon className="size-4 text-brand-600" /> Imagem de Capa
                </h3>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-brand-500/50 bg-brand-50/40 px-3 py-3 text-xs font-semibold text-brand-700 hover:bg-brand-50 dark:bg-brand-950/30 dark:text-brand-300">
                  <Upload className="size-4" /> Enviar Foto do Computador
                  <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                </label>
                <Input
                  type="text"
                  placeholder="Ou cole a URL da imagem (https://...)"
                  value={coverImage.startsWith("data:") ? "" : coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  className="text-xs"
                />
                {coverImage && (
                  <div className="relative overflow-hidden rounded-xl border border-border">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={coverImage} alt="Preview capa" className="h-32 w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setCoverImage("")}
                      className="absolute top-2 right-2 rounded-md bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-white"
                    >
                      Remover
                    </button>
                  </div>
                )}
              </Card>

              {/* Otimizador de SEO (Google Preview) */}
              <Card className="space-y-3 p-5">
                <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-ink">
                  <Sparkles className="size-4 text-amber-500" /> Otimização SEO (Google)
                </h3>
                <div>
                  <Label>Título SEO ({effectiveSeoTitle.length}/65)</Label>
                  <Input
                    value={seoTitle}
                    onChange={(e) => setSeoTitle(e.target.value)}
                    placeholder="Se vazio, usa o título da notícia"
                    className="text-xs"
                  />
                </div>
                <div>
                  <Label>Meta Description ({effectiveSeoDesc.length}/160)</Label>
                  <textarea
                    rows={2}
                    value={seoDescription}
                    onChange={(e) => setSeoDescription(e.target.value)}
                    placeholder="Se vazia, usa o resumo da notícia"
                    className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                  />
                </div>

                {/* Simulação do Card no Google */}
                <div className="rounded-xl border border-border bg-white p-3 text-left shadow-2xs dark:bg-slate-900">
                  <p className="truncate text-[10px] text-emerald-700 dark:text-emerald-400">
                    https://gwdigitalcompany.com › blog › {effectiveSlug}
                  </p>
                  <p className="mt-0.5 line-clamp-1 text-sm font-medium text-blue-700 dark:text-blue-400">
                    {effectiveSeoTitle}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-600 dark:text-slate-300">
                    {effectiveSeoDesc}
                  </p>
                </div>
              </Card>
            </div>
          </form>
        )}

        {/* ABA 3: CENTRAL DE SEO & INDEXAÇÃO GOOGLE / BING */}
        {tab === "seo" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="space-y-4 p-6 lg:col-span-7">
              <div className="flex items-center gap-2">
                <Globe className="size-5 text-brand-600" />
                <h2 className="font-display text-lg font-bold text-ink">
                  Checklist Técnico de SEO (Já Ativo na Plataforma)
                </h2>
              </div>

              <div className="space-y-2.5 text-xs">
                {[
                  {
                    title: "Sitemap XML Dinâmico (/sitemap.xml)",
                    desc: "Lista automaticamente todas as páginas institucionais, 8 setores, 18 produtos e cada nova notícia publicada aqui.",
                    href: "/sitemap.xml",
                  },
                  {
                    title: "Robots.txt Configurado (/robots.txt)",
                    desc: "Autoriza Googlebot e Bingbot a indexar todo o conteúdo público e protege /admin e /api.",
                    href: "/robots.txt",
                  },
                  {
                    title: "Dados Estruturados JSON-LD (Organization, WebSite & NewsArticle)",
                    desc: "Permite que o Google exiba logo, nome da empresa, data da notícia e Rich Snippets nos resultados.",
                    href: "https://search.google.com/test/rich-results?url=https%3A%2F%2Fgwdigitalcompany.com",
                  },
                  {
                    title: "OpenGraph, Twitter Cards, Canonical URLs & Favicon",
                    desc: "Links compartilhados no WhatsApp, LinkedIn e Google exibem a imagem oficial e descrição exata de cada notícia.",
                    href: "/blog",
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="flex items-start justify-between gap-3 rounded-xl border border-border bg-surface-alt p-3.5"
                  >
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                      <div>
                        <p className="font-bold text-ink">{item.title}</p>
                        <p className="mt-0.5 text-ink-muted">{item.desc}</p>
                      </div>
                    </div>
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 font-semibold text-brand-600 hover:underline dark:text-brand-300"
                    >
                      Testar ↗
                    </a>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="space-y-4 p-6 lg:col-span-5">
              <h3 className="font-display text-base font-bold text-ink">
                Como Indexar no Google & Bing Hoje (3 Passos)
              </h3>
              <ol className="list-decimal space-y-3 pl-4 text-xs leading-relaxed text-ink-muted">
                <li>
                  <strong className="text-ink">Google Search Console:</strong> Acesse{" "}
                  <a
                    href="https://search.google.com/search-console"
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-brand-600 underline"
                  >
                    search.google.com/search-console
                  </a>
                  , clique em <em>Adicionar propriedade</em> → escolha <strong>Domínio</strong> → digite{" "}
                  <code className="font-mono text-ink">gwdigitalcompany.com</code>.
                </li>
                <li>
                  <strong className="text-ink">Verificação DNS no Plesk:</strong> Copie o código{" "}
                  <code className="font-mono text-ink">google-site-verification=...</code> e adicione como registro{" "}
                  <strong>TXT</strong> na zona DNS de <code className="font-mono text-ink">gwdigitalcompany.com</code>{" "}
                  (ou na variável <code className="font-mono text-ink">NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION</code> no{" "}
                  <code className="font-mono text-ink">.env</code>).
                </li>
                <li>
                  <strong className="text-ink">Enviar o Sitemap:</strong> No menu esquerdo do Google Search Console →{" "}
                  <strong>Sitemaps</strong> → digite <code className="font-mono text-ink">sitemap.xml</code> e clique
                  em <strong>Enviar</strong>. Repita no{" "}
                  <a
                    href="https://www.bing.com/webmasters"
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-brand-600 underline"
                  >
                    Bing Webmaster Tools
                  </a>{" "}
                  (pode importar direto do Google Search Console em 1 clique!).
                </li>
              </ol>

              <div className="rounded-xl border border-brand-500/25 bg-brand-50/50 p-3.5 text-[11px] text-ink dark:bg-brand-950/30">
                <strong>Dica de ranqueamento:</strong> Publique 1 a 2 notícias por semana aqui no painel usando palavras
                buscadas na Guiné-Bissau (ex: <em>transporte Bissau Bubaque, bilhete digital Guiné-Bissau, governo digital
                Bissau, pagamentos móveis GWDC</em>) — o sitemap atualiza automaticamente a cada publicação!
              </div>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}

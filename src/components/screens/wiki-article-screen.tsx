import {
  Box,
  Button,
  Chip,
  Divider,
  Card,
  CircularProgress,
  Grid,
  Typography,
  useTheme
} from "@mui/material";
import { useAtomValue, useSetAtom } from "jotai";
import { DateTime } from "luxon";
import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import { useNavigate, useParams } from "react-router";
import backIcon from "../../../resources/img/wiki/back-to-wiki.svg";
import coverPlaceholder from "../../../resources/img/wiki/cover-placeholder.png";
import bestPracticeIcon from "../../../resources/img/wiki/best-practice.svg";
import mandatoryRuleIcon from "../../../resources/img/wiki/mandatory-rule.svg";
import { getArticleRequirement } from "src/utils/wiki-utils";
import { getFullUserName } from "src/utils/user-name-utils";
import { articleAtom, draftArticleAtom } from "src/atoms/article";
import { userProfileAtom } from "src/atoms/auth";
import { errorAtom } from "src/atoms/error";
import { usersAtom } from "src/atoms/user";
import type { Article, ArticleMetadata, User } from "src/generated/homeLambdasClient";
import { useLambdasApi } from "src/hooks/use-api";
import { useSnackbar } from "src/hooks/use-snackbar";
import useUserRole from "src/hooks/use-user-role";
import strings from "src/localization/strings";
import {
  getImageContainerStyle,
  getImageMaxWidth,
  parseImageMetadata
} from "src/utils/image-style-utils";
import { formatDate } from "src/utils/time-utils";
import BackButton from "../generics/back-button";
import ActionButton from "../wiki-documentation/action-button";
import ArticleListItem from "../wiki-documentation/article-list-item";
import CreateOrEditArticleForm from "../wiki-documentation/create-article-form";
import "../wiki-documentation/rich-text-editor/editor.css";

/**
 * Custom image component for ReactMarkdown that handles size and alignment metadata
 */
const MarkdownImage = (props: React.ImgHTMLAttributes<HTMLImageElement>) => {
  const { alt, size, alignment } = parseImageMetadata(props.alt || "");

  const maxWidth = getImageMaxWidth(size);
  const containerStyle = getImageContainerStyle(alignment, maxWidth);

  return (
    <div style={containerStyle}>
      <img
        {...props}
        alt={alt}
        style={{
          display: "block",
          width: "100%",
          borderRadius: "15px"
        }}
      />
    </div>
  );
};

/**
 * Custom code component for ReactMarkdown
 */
const MarkdownCode = ({
  inline,
  ...props
}: React.HTMLAttributes<HTMLElement> & { inline?: boolean }) => (
  <code {...props} className={!inline ? "editor-code" : ""} />
);

/**
 * Custom blockquote component for ReactMarkdown
 */
const MarkdownBlockquote = (props: React.BlockquoteHTMLAttributes<HTMLQuoteElement>) => {
  const theme = useTheme();

  return (
    <blockquote
      {...props}
      style={{
        margin: 0,
        marginLeft: 20,
        marginBottom: 10,
        fontSize: 15,
        color: theme.palette.text.secondary,
        borderLeft: `4px solid ${theme.palette.divider}`,
        paddingLeft: 16
      }}
    />
  );
};
/**
 * Custom component for MarkdownLink
 */
const MarkdownLink = (props: React.AnchorHTMLAttributes<HTMLAnchorElement>) => {
  const theme = useTheme();
  const isWikiLink = typeof props.href === "string" && props.href.startsWith("/wiki-documentation");

  return (
    <a
      {...props}
      style={{
        color: isWikiLink ? theme.palette.primary.main : theme.palette.text.primary,
        textDecoration: "underline",
        textUnderlineOffset: "2px"
      }}
    >
      {props.children}
    </a>
  );
};

/**
 * Article screen component displaying the article content.
 */
const ArticleScreen = () => {
  const theme = useTheme();
  const { adminMode } = useUserRole();
  const setError = useSetAtom(errorAtom);
  const { "*": path } = useParams();
  const { articleApi } = useLambdasApi();
  const [article, setArticle] = useState<Article>();
  const [connectedArticles, setConnectedArticles] = useState<ArticleMetadata[]>([]);
  const [loading, setLoading] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const users = useAtomValue(usersAtom);
  const userProfile = useAtomValue(userProfileAtom);
  const loggedInUser = users.find((users: User) => users.id === userProfile?.id);
  const showSnackbar = useSnackbar();
  const setArticlesAtom = useSetAtom(articleAtom);
  const setDraftArticlesAtom = useSetAtom(draftArticleAtom);
  const navigate = useNavigate();

  useEffect(() => {
    fetchArticle();
  }, [path]);

  const handleClose = () => {
    setFormOpen(false);
  };
  /**
   * Loads article and connected articles by path, updates state,
   * records article read, handles errors, and manages loading state.
   */
  const fetchArticle = async () => {
    if (path) {
      setLoading(true);
      try {
        const article = await articleApi.getArticleByPath({ path });
        if (!adminMode) {
          const connectedArticles = await articleApi.getArticles({
            pathPrefix: article.path.slice(0, article.path.lastIndexOf("/"))
          });
          const filteredConnectedArticles = connectedArticles.filter(
            (connectedArticle) => article.id !== connectedArticle.id
          );
          setConnectedArticles(filteredConnectedArticles);
        }
        setArticle(article);
        recordReadArticle(article);
      } catch (error: any) {
        const message = (await error.response.json()).message;
        setError(message);
      }
    }
    setTimeout(() => {
      setLoading(false);
    }, 1000);
  };
  /**
   * Records that the currently logged-in user has read the specified article.
   *
   * If the article or its ID is missing, or if the user has already been recorded as having read it,
   * the function exits early without making an API call.
   *
   * @param {Article | undefined} article - The article object to mark as read.
   *
   * @returns {Promise<void>} A promise that resolves once the read record is processed.
   */
  const recordReadArticle = async (article?: Article) => {
    const userId = loggedInUser?.id;
    if (!article || !article.id || !userId) return;
    if (article.readBy?.includes(userId)) return;
    try {
      await articleApi.readArticle({ id: article.id, readArticleRequest: { user: userId } });
      setArticle((prev) => (prev ? { ...prev, readBy: [...(prev.readBy || []), userId] } : prev));
    } catch (error: any) {
      const message = (await error.response.json()).message;
      setError(message);
    }
  };

  /**
   * Approves the current article by marking it as not a draft and updating the last editor.
   *
   * This function will:
   * - Update the article via the API.
   * - Update the relevant article lists (`draftArticlesAtom` and `articlesAtom`) based on admin mode.
   * - Update the UI state with the updated article and show a success snackbar.
   * - Handle API errors and set the error message in state.
   *
   */
  const handleApprove = async () => {
    if (!article?.id) return;

    const updatedArticle: Article = {
      ...article,
      draft: false,
      lastUpdatedBy: loggedInUser?.id || ""
    };
    try {
      const response = await articleApi.updateArticle({ article: updatedArticle, id: article.id });
      if (!adminMode) {
        setDraftArticlesAtom((articles) => [response, ...(articles || [])]);
        setArticlesAtom((articles) =>
          (articles || []).filter((article) => article.id !== response.id)
        );
      } else {
        if (article.draft)
          setDraftArticlesAtom((articles) =>
            (articles || []).filter((article) => article.id !== response.id)
          );
        else
          setArticlesAtom((articles) =>
            (articles || []).filter((article) => article.id !== response.id)
          );
        setArticlesAtom((articles) => [response, ...(articles || [])]);
        if (setArticle) setArticle(updatedArticle);
      }
      showSnackbar(strings.snackbar.articleApproved);
      if (adminMode) {
        navigate("/admin/wiki-documentation");
      }
    } catch (error: any) {
      const message = (await error.response.json()).message;
      setError(message);
    }
  };

  const requirement = article ? getArticleRequirement(article) : "general";
  const author = users.find((user) => user.id === (article?.lastUpdatedBy || article?.createdBy));
  const date = article?.lastUpdatedAt || article?.createdAt;

  return (
    <>
      {loading ? (
        <Card
          sx={{
            p: "25%",
            display: "flex",
            justifyContent: "center"
          }}
        >
          <CircularProgress sx={{ scale: "150%" }} />
        </Card>
      ) : (
        <>
          {" "}
          {formOpen ? (
            <CreateOrEditArticleForm
              handleClose={handleClose}
              action="edit"
              article={article}
              setArticle={setArticle}
              adminMode={adminMode}
            />
          ) : (
            <>
              {!adminMode && (
                <Button
                  onClick={() => navigate("/wiki-documentation")}
                  sx={{
                    mb: 2,
                    p: 0,
                    gap: 1,
                    color: "text.primary",
                    textTransform: "none",
                    fontSize: 14,
                    fontWeight: 600
                  }}
                >
                  <img src={backIcon} alt="" />
                  {strings.wikiDocumentation.backToWiki}
                </Button>
              )}
              {adminMode && (
                <Grid container spacing={1.5} sx={{ marginBottom: 3, marginTop: 0.5 }}>
                  <Grid size={6}>
                    <ActionButton onClick={() => setFormOpen(true)}>
                      {strings.wikiDocumentation.edit}
                    </ActionButton>
                  </Grid>
                  <Grid size={6}>
                    <ActionButton onClick={handleApprove}>
                      {strings.wikiDocumentation.approve}
                    </ActionButton>
                  </Grid>
                </Grid>
              )}
              <Card
                sx={{
                  padding: adminMode ? 3 : 0,
                  maxWidth: adminMode ? undefined : 1100,
                  mx: "auto",
                  borderRadius: adminMode ? undefined : 0,
                  boxShadow: adminMode ? undefined : "none",
                  marginBottom: 3,
                  backgroundColor: theme.palette.background.paper,
                  color: theme.palette.text.primary
                }}
              >
                {!adminMode && article ? (
                  <>
                    <Box sx={{ position: "relative", mb: theme.spaces.xxl }}>
                      <Box
                        component="img"
                        src={article.coverImage || coverPlaceholder}
                        alt=""
                        sx={{
                          display: "block",
                          width: "100%",
                          height: { xs: 220, md: 300 },
                          objectFit: "cover"
                        }}
                      />
                      {requirement !== "general" && (
                        <Chip
                          icon={
                            <img
                              src={
                                requirement === "mandatory" ? mandatoryRuleIcon : bestPracticeIcon
                              }
                              alt=""
                            />
                          }
                          label={
                            requirement === "mandatory"
                              ? strings.wikiDocumentation.mandatoryRule
                              : strings.wikiDocumentation.bestPractice
                          }
                          sx={{
                            position: "absolute",
                            bottom: theme.spaces.s,
                            left: theme.spaces.s,
                            bgcolor: "background.paper",
                            height: 20,
                            fontSize: 12
                          }}
                        />
                      )}
                    </Box>
                    <Box
                      sx={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: theme.spaces.m,
                        mb: theme.spaces.xxl
                      }}
                    >
                      {article.tags?.map((tag) => (
                        <Chip
                          key={tag}
                          label={tag}
                          sx={{
                            height: 26,
                            bgcolor: "#cce0e5",
                            color: theme.palette.text.accentSecondary,
                            fontSize: 14,
                            fontWeight: 500
                          }}
                        />
                      ))}
                    </Box>
                    <Typography component="h1" variant="h2" sx={{ mb: theme.spaces.l }}>
                      {article.title}
                    </Typography>
                    <Typography sx={{ fontSize: 14, lineHeight: 1.6, mb: theme.spaces.l }}>
                      {article.description}
                    </Typography>
                    <Typography sx={{ fontSize: 14, mb: theme.spaces.xxl }}>
                      {date &&
                        strings.formatString(
                          strings.wikiDocumentation.createdBy,
                          formatDate(DateTime.fromJSDate(date)),
                          getFullUserName(author)
                        )}
                    </Typography>
                    <Divider sx={{ mb: theme.spaces.xxl }} />
                  </>
                ) : (
                  <>
                    {/* Title */}
                    {article?.title && (
                      <Typography variant="h4" sx={{ marginBottom: 2 }}>
                        {article.title}
                      </Typography>
                    )}

                    {/* Main Image */}
                    {article?.coverImage && (
                      <Box
                        component="img"
                        src={article.coverImage}
                        alt={article.title || strings.wikiDocumentation.imagePreview}
                        sx={{
                          width: "100%",
                          maxHeight: 400,
                          objectFit: "contain",
                          borderRadius: 2,
                          mb: 2
                        }}
                      />
                    )}
                    {/* Created / Updated Dates */}
                    <Typography
                      variant="body2"
                      sx={{
                        color: "text.secondary",
                        mb: 2
                      }}
                    >
                      {article?.createdAt &&
                        `${strings.wikiDocumentation.created}: ${formatDate(DateTime.fromJSDate(article.createdAt))}`}
                      {article?.lastUpdatedAt &&
                        ` | ${strings.wikiDocumentation.lastUpdated}: ${formatDate(DateTime.fromJSDate(article.lastUpdatedAt))}`}
                    </Typography>
                    {/* Tags */}
                    {article?.tags && article.tags.length > 0 && (
                      <Box sx={{ mb: 2 }}>
                        {article.tags.map((tag: string, index: number) => (
                          <Box
                            key={`tag-${index}-${tag}`}
                            component="span"
                            sx={{
                              display: "inline-block",
                              backgroundColor: theme.palette.background.paper,
                              color: theme.palette.text.primary,
                              borderRadius: "20px",
                              px: 2,
                              py: 0.5,
                              mr: 1,
                              mb: 1,
                              fontSize: "0.875rem"
                            }}
                          >
                            {tag}
                          </Box>
                        ))}
                      </Box>
                    )}
                  </>
                )}
                {/* Markdown Content */}
                <ReactMarkdown
                  components={{
                    a: MarkdownLink,
                    img: MarkdownImage,
                    code: MarkdownCode,
                    blockquote: MarkdownBlockquote
                  }}
                >
                  {article?.content || ""}
                </ReactMarkdown>
              </Card>

              {!adminMode && connectedArticles.length !== 0 && (
                <Box sx={{ marginBottom: 3 }}>
                  <Typography variant="h5" sx={{ marginLeft: 3, marginBottom: 3 }}>
                    {strings.wikiDocumentation.connectedArticles}
                  </Typography>
                  {connectedArticles.map((article) => (
                    <Box key={`connected-article-${article.id}`} sx={{ marginBottom: 4 }}>
                      <ArticleListItem article={article} />
                    </Box>
                  ))}
                </Box>
              )}
              {adminMode && <BackButton styles={{ padding: "6px" }} />}
            </>
          )}
        </>
      )}
    </>
  );
};

export default ArticleScreen;

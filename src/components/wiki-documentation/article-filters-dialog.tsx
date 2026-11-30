import {
  Box,
  Button,
  Checkbox,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  InputAdornment,
  TextField,
  Typography,
  useTheme
} from "@mui/material";
import { useId, useState } from "react";
import closeIcon from "../../../resources/img/wiki/editor/close.svg";
import expandIcon from "../../../resources/img/wiki/editor/expand.svg";
import collapseIcon from "../../../resources/img/wiki/editor/collapse.svg";
import searchIcon from "../../../resources/img/wiki/search.svg";
import strings from "src/localization/strings";
import type { ArticleRequirement } from "src/utils/wiki-utils";

interface Props {
  tags: string[];
  selectedTags: string[];
  requirements: ArticleRequirement[];
  onClose: () => void;
  onApply: (tags: string[], requirements: ArticleRequirement[]) => void;
}

const ArticleFiltersDialog = ({ tags, selectedTags, requirements, onClose, onApply }: Props) => {
  const theme = useTheme();
  const labels = strings.wikiDocumentation;
  const titleId = useId();
  const [search, setSearch] = useState("");
  const [draftTags, setDraftTags] = useState(selectedTags);
  const [draftRequirements, setDraftRequirements] = useState(requirements);
  const [requirementsOpen, setRequirementsOpen] = useState(true);
  const [tagsOpen, setTagsOpen] = useState(false);
  const query = search.trim().toLocaleLowerCase();
  const levels: { value: ArticleRequirement; label: string }[] = [
    { value: "mandatory", label: labels.mandatoryRule },
    { value: "bestPractice", label: labels.bestPractice },
    { value: "general", label: labels.general }
  ];
  const changed =
    draftTags.length !== selectedTags.length ||
    draftTags.some((tag) => !selectedTags.includes(tag)) ||
    draftRequirements.length !== requirements.length ||
    draftRequirements.some((level) => !requirements.includes(level));
  const buttonStyles = {
    borderRadius: theme.radius.s,
    px: theme.spaces.m,
    py: theme.spaces.s,
    fontSize: 14,
    fontWeight: 600,
    lineHeight: 1.6,
    textTransform: "none",
    color: "#222",
    bgcolor: theme.palette.buttons.secondaryBg,
    "&:hover": { bgcolor: theme.palette.buttons.secondaryHover },
    "&.Mui-disabled": { bgcolor: theme.palette.buttons.disabledBg }
  };
  const checkStyles = {
    display: "flex",
    m: 0,
    mb: theme.spaces.s,
    gap: theme.spaces.s,
    alignItems: "flex-start",
    "& .MuiFormControlLabel-label": { fontSize: 16, lineHeight: 1.6, overflowWrap: "anywhere" }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      aria-labelledby={titleId}
      fullWidth
      maxWidth={false}
      slotProps={{
        backdrop: { sx: { bgcolor: "rgba(34,34,34,0.25)" } },
        paper: {
          sx: {
            width: 470,
            maxWidth: "calc(100% - 32px)",
            m: 2,
            p: theme.spaces.m,
            borderRadius: theme.radius.s,
            boxShadow: "none",
            backgroundImage: "none"
          }
        }
      }}
    >
      <DialogTitle
        id={titleId}
        sx={{
          p: 0,
          mb: theme.spaces.l,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          typography: "h4"
        }}
      >
        {labels.filters}
        <IconButton
          onClick={onClose}
          aria-label={labels.closeCoverDialog}
          sx={{ p: theme.spaces.xs }}
        >
          <img src={closeIcon} alt="" />
        </IconButton>
      </DialogTitle>
      <DialogContent sx={{ p: 0, display: "grid", gap: theme.spaces.m }}>
        <TextField
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={strings.placeHolder.search}
          fullWidth
          size="small"
          sx={{ "& .MuiOutlinedInput-root": { borderRadius: theme.radius.s, fontSize: 14 } }}
          slotProps={{
            htmlInput: { "aria-label": strings.placeHolder.search },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <img src={searchIcon} alt="" />
                </InputAdornment>
              )
            }
          }}
        />
        <Box>
          <Button
            onClick={() => setRequirementsOpen(!requirementsOpen)}
            aria-expanded={requirementsOpen}
            sx={{ p: 0, gap: 1, color: "text.primary", textTransform: "none", fontWeight: 500 }}
          >
            <img src={requirementsOpen ? collapseIcon : expandIcon} alt="" />
            {labels.requirementLevel}
          </Button>
          <Collapse in={requirementsOpen || Boolean(query)}>
            <Box sx={{ pl: theme.spaces.xl, pt: theme.spaces.s }}>
              {levels
                .filter((level) => level.label.toLocaleLowerCase().includes(query))
                .map((level) => (
                  <FormControlLabel
                    key={level.value}
                    label={level.label}
                    sx={checkStyles}
                    control={
                      <Checkbox
                        size="small"
                        sx={{ p: 0, mt: "2px" }}
                        checked={draftRequirements.includes(level.value)}
                        onChange={(_event, checked) =>
                          setDraftRequirements((current) =>
                            checked
                              ? [...current, level.value]
                              : current.filter((value) => value !== level.value)
                          )
                        }
                      />
                    }
                  />
                ))}
            </Box>
          </Collapse>
        </Box>
        <Box>
          <Button
            onClick={() => setTagsOpen(!tagsOpen)}
            aria-expanded={tagsOpen}
            sx={{ p: 0, gap: 1, color: "text.primary", textTransform: "none", fontWeight: 500 }}
          >
            <img src={tagsOpen ? collapseIcon : expandIcon} alt="" />
            {labels.labelTags}
          </Button>
          <Collapse in={tagsOpen || Boolean(query)}>
            <Box
              sx={{ pl: theme.spaces.xl, pt: theme.spaces.s, maxHeight: 280, overflowY: "auto" }}
            >
              {tags
                .filter((tag) => tag.toLocaleLowerCase().includes(query))
                .map((tag) => (
                  <FormControlLabel
                    key={tag}
                    label={tag}
                    sx={checkStyles}
                    control={
                      <Checkbox
                        size="small"
                        sx={{ p: 0, mt: "2px" }}
                        checked={draftTags.includes(tag)}
                        onChange={(_event, checked) =>
                          setDraftTags((current) =>
                            checked ? [...current, tag] : current.filter((value) => value !== tag)
                          )
                        }
                      />
                    }
                  />
                ))}
              {!tags.some((tag) => tag.toLocaleLowerCase().includes(query)) && (
                <Typography variant="body2">{labels.noTagsFound}</Typography>
              )}
            </Box>
          </Collapse>
        </Box>
      </DialogContent>
      <DialogActions sx={{ p: 0, pt: theme.spaces.xxl, justifyContent: "space-between" }}>
        <Button
          disabled={!draftTags.length && !draftRequirements.length}
          onClick={() => {
            setDraftTags([]);
            setDraftRequirements([]);
          }}
          sx={buttonStyles}
        >
          {labels.clearAll}
        </Button>
        <Button
          disabled={!changed}
          onClick={() => onApply(draftTags, draftRequirements)}
          sx={{
            ...buttonStyles,
            bgcolor: theme.palette.buttons.primary,
            "&:hover": { bgcolor: theme.palette.buttons.hover }
          }}
        >
          {labels.applyFilters}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ArticleFiltersDialog;

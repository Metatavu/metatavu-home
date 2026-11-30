import {
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  IconButton,
  InputAdornment,
  TextField,
  Typography,
  useTheme
} from "@mui/material";
import { useId, useState } from "react";
import closeIcon from "../../../resources/img/wiki/editor/close.svg";
import searchIcon from "../../../resources/img/wiki/search.svg";
import strings from "src/localization/strings";

interface Props {
  tags: string[];
  selectedTags: string[];
  onClose: () => void;
  onSave: (tags: string[]) => void;
}

const ArticleTagsDialog = ({ tags, selectedTags, onClose, onSave }: Props) => {
  const theme = useTheme();
  const labels = strings.wikiDocumentation;
  const titleId = useId();
  const newTagId = useId();
  const [selection, setSelection] = useState(selectedTags);
  const [createdTags, setCreatedTags] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [newTag, setNewTag] = useState("");
  const options = [...new Set([...tags, ...selectedTags, ...createdTags])];
  const filteredTags = options.filter((tag) =>
    tag.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())
  );
  const trimmedTag = newTag.trim();
  const canCreate =
    Boolean(trimmedTag) &&
    !options.some((tag) => tag.toLocaleLowerCase() === trimmedTag.toLocaleLowerCase());
  const changed =
    selection.length !== selectedTags.length ||
    selection.some((tag) => !selectedTags.includes(tag));

  const createTag = () => {
    if (!canCreate) return;
    setCreatedTags((current) => [...current, trimmedTag]);
    setSelection((current) => [...current, trimmedTag]);
    setNewTag("");
    setSearch("");
  };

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
  const inputStyles = {
    "& .MuiOutlinedInput-root": { borderRadius: theme.radius.s, fontSize: 14 },
    "& .MuiOutlinedInput-notchedOutline": { borderColor: theme.palette.border.primary }
  };

  return (
    <Dialog
      open
      fullWidth
      maxWidth={false}
      aria-labelledby={titleId}
      onClose={onClose}
      slotProps={{
        backdrop: { sx: { bgcolor: "rgba(34, 34, 34, 0.25)" } },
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
          alignItems: "center",
          justifyContent: "space-between",
          typography: "h4"
        }}
      >
        {labels.addTags}
        <IconButton
          aria-label={labels.closeCoverDialog}
          onClick={onClose}
          sx={{ p: theme.spaces.xs }}
        >
          <img src={closeIcon} alt="" />
        </IconButton>
      </DialogTitle>
      <DialogContent sx={{ p: 0, display: "grid", gap: theme.spaces.l }}>
        <TextField
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={strings.placeHolder.search}
          size="small"
          fullWidth
          sx={inputStyles}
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
        <Box sx={{ height: 300, overflowY: "auto" }}>
          <Typography sx={{ fontSize: 16, fontWeight: 500, mb: theme.spaces.s }}>
            {labels.allTags}
          </Typography>
          {filteredTags.length === 0 && (
            <Typography variant="body2">{labels.noTagsFound}</Typography>
          )}
          {filteredTags.map((tag) => (
            <FormControlLabel
              key={tag}
              label={tag}
              sx={{
                display: "flex",
                alignItems: "flex-start",
                m: 0,
                mb: theme.spaces.s,
                gap: theme.spaces.s,
                "& .MuiFormControlLabel-label": {
                  fontSize: 16,
                  lineHeight: 1.6,
                  overflowWrap: "anywhere"
                }
              }}
              control={
                <Checkbox
                  checked={selection.includes(tag)}
                  onChange={(_event, checked) =>
                    setSelection((current) =>
                      checked ? [...current, tag] : current.filter((value) => value !== tag)
                    )
                  }
                  size="small"
                  sx={{
                    p: 0,
                    mt: "2px",
                    color: "text.primary",
                    "&.Mui-checked": { color: theme.palette.text.accent }
                  }}
                />
              }
            />
          ))}
        </Box>
        <Divider />
        <Box>
          <Typography
            component="label"
            htmlFor={newTagId}
            sx={{ display: "block", fontSize: 16, fontWeight: 500, mb: theme.spaces.xs }}
          >
            {labels.createNewTag}
          </Typography>
          <Box
            component="form"
            onSubmit={(event) => {
              event.preventDefault();
              createTag();
            }}
            sx={{ display: "flex", gap: theme.spaces.s }}
          >
            <TextField
              id={newTagId}
              value={newTag}
              onChange={(event) => setNewTag(event.target.value)}
              placeholder={labels.newTagPlaceholder}
              size="small"
              fullWidth
              sx={inputStyles}
            />
            <Button type="submit" disabled={!canCreate} sx={buttonStyles}>
              {strings.form.create}
            </Button>
          </Box>
        </Box>
      </DialogContent>
      <DialogActions sx={{ p: 0, pt: theme.spaces.xxl, justifyContent: "space-between" }}>
        <Button onClick={onClose} sx={buttonStyles}>
          {labels.cancel}
        </Button>
        <Button
          disabled={!changed}
          onClick={() => onSave(selection)}
          sx={{
            ...buttonStyles,
            bgcolor: theme.palette.buttons.primary,
            "&:hover": { bgcolor: theme.palette.buttons.hover }
          }}
        >
          {strings.label.save}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ArticleTagsDialog;

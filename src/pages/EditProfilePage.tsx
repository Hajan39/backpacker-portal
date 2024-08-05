import { Close } from "@mui/icons-material";
import {
  Avatar,
  Box,
  Button,
  Checkbox,
  Chip,
  FormControl,
  FormControlLabel,
  FormLabel,
  IconButton,
  ImageList,
  ImageListItem,
  ImageListItemBar,
  Paper,
  Radio,
  RadioGroup,
  TextField,
  Typography
} from "@mui/material";
import { Timestamp } from "firebase/firestore";
import React, { KeyboardEventHandler, useEffect, useState } from "react";
import CountrySelect from "../components/common/CountrySelect";
import { useAuthContext } from "../contexts/AuthContext";
import { IUserProfile } from "../interfaces/IUserProfile";
import {
  getSingleUserProfile,
  handleDeleteAdditionalPhoto,
  updateUserProfile,
  uploadProfilePicture,
  uploadUserPictures,
} from "../services/userProfileService";
import { resizeFile, resizeFiles } from "../utils/imageEditor";

const EditProfilePage: React.FC = () => {
  const { currentUser: user } = useAuthContext();
  const [profile, setProfile] = useState<IUserProfile | null>(null);
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [showInDating, setShowInDating] = useState(false);
  const [countriesToVisit, setCountriesToVisit] = useState<string[]>([]);
  const [gender, setGender] = useState<string>();
  const [countriesVisited, setCountriesVisited] = useState<string[]>([]);
  const [interests, setInterests] = useState<string[]>([]);
  const [currentInterest, setCurrentInterest] = useState<string>("");
  const [profilePictureUrl, setProfilePictureUrl] = useState("");
  const [additionalPhotos, setAdditionalPhotos] = useState<string[]>([]);

  useEffect(() => {
    if (user) {
      getSingleUserProfile(user.uid).then((data) => {
        if (data) {
          setProfile(data);
          setName(data.displayName);
          setBio(data.bio || "");
          setShowInDating(data.showInDating || false);
          setCountriesToVisit(data.countriesToVisit || []);
          setGender(data.gender);
          setCountriesVisited(data.countriesVisited || []);
          setInterests(data.interests || []);
          setProfilePictureUrl(data.profilePictureUrl || "");
          setAdditionalPhotos(data.photos || []);
        }
      });
    }
  }, [user]);

  const onKeyPress: KeyboardEventHandler<HTMLDivElement> = (e) => {
    if (e.key === "Enter") {
      if (currentInterest.length > 0) {
        setInterests((prev) => [...prev, currentInterest.trim()]);
        setCurrentInterest("");
      }
    }
    return e;
  };

  const handleSaveProfile = async () => {
    if (user && profile) {
      updateUserProfile(user.uid, {
        displayName: name,
        bio,
        showInDating,
        countriesToVisit,
        countriesVisited,
        interests,
        profilePictureUrl,
        photos: additionalPhotos,
      });
    }
  };

  const handleDeleteInterest = (item: string) => () => {
    setInterests((prev) => prev.filter((int) => int !== item));
  };

  const handleUploadProfilePicture = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (event.target.files && event.target.files[0] && user?.uid) {
      const file = event.target.files[0];
      setProfilePictureUrl(URL.createObjectURL(file))
      const resized = await resizeFile(file);

      const profilePicture = await uploadProfilePicture(
        user.uid,
        resized,
        profilePictureUrl
      );
      setProfilePictureUrl(profilePicture);
      updateUserProfile(user.uid, {
        profilePictureUrl: profilePicture,
        updatedAt: Timestamp.now(),
      });

    }
  };

  const handleUploadAdditionalPhotos = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (event.target.files && user?.uid) {
      const files = Array.from(event.target.files);
      const localUrls = files.map((file) => URL.createObjectURL(file));
      setAdditionalPhotos([...additionalPhotos, ...localUrls]);
      const resized = await resizeFiles(files);

      const urls = await uploadUserPictures(user.uid, resized);

      setAdditionalPhotos((prev) => [
        ...prev.filter((photo) => !localUrls.includes(photo)),
        ...urls,
      ]);
      updateUserProfile(user.uid, {
        photos: Array.from(new Set([
          ...additionalPhotos.filter((photo) => !localUrls.includes(photo)),
          ...urls,
        ])),
        updatedAt: Timestamp.now(),
      });
    }
  };

  const handleDeleteImage = (photoUrl: string) => {
    if (user) {
      handleDeleteAdditionalPhoto(photoUrl);

      setAdditionalPhotos(additionalPhotos.filter((url) => url !== photoUrl));

      updateUserProfile(user.uid, {
        photos: additionalPhotos.filter((url) => url !== photoUrl),
        updatedAt: Timestamp.now(),
      });
    }
  };

  return (
    <Box sx={{ maxWidth: 600, margin: "0 auto", padding: 2 }}>
      <Typography variant="h4" gutterBottom>
        Upravit Profil
      </Typography>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <label style={{ alignSelf: "center" }} htmlFor="upload-profile-picture">
          <Avatar
            src={profilePictureUrl}
            sx={{ width: 100, height: 100, alignSelf: "center" }}
          />
        </label>
        <input
          accept="image/*"
          id="upload-profile-picture"
          type="file"
          style={{ display: "none" }}
          onChange={handleUploadProfilePicture}
        />

        <TextField
          label="Jméno"
          value={name}
          onChange={(e) => setName(e.target.value)}
          fullWidth
        />
        <FormControl>
          <FormLabel id="demo-radio-buttons-group-label">Gender</FormLabel>
          <RadioGroup
            row
            value={bio}
            onChange={(_, bio) => setBio(bio)}
            aria-labelledby="demo-radio-buttons-group-label"
            defaultValue="female"
            name="radio-buttons-group"
          >
            <FormControlLabel
              value="female"
              control={<Radio />}
              label="Female"
            />
            <FormControlLabel value="male" control={<Radio />} label="Male" />
            <FormControlLabel value="other" control={<Radio />} label="Other" />
          </RadioGroup>
        </FormControl>
        <TextField
          label="O mně"
          value={gender}
          onChange={(e) => setGender(e.target.value)}
          multiline
          rows={4}
          fullWidth
        />
        <FormControlLabel
          control={
            <Checkbox
              checked={showInDating}
              onChange={(e) => setShowInDating(e.target.checked)}
            />
          }
          label="Zobrazit v cestovatelské seznamce"
        />
        <CountrySelect
          label="Navštívené země"
          selected={countriesVisited}
          onChange={setCountriesVisited}
        />
        <Paper
          sx={{
            display: "flex",
            justifyContent: "center",
            flexWrap: "wrap",
            listStyle: "none",
            p: 0.5,
            m: 0,
          }}
          component="ul"
        >
          {interests.map((data) => {
            return (
              <Chip
                key={data}
                style={{ marginRight: 2 }}
                label={data}
                onDelete={handleDeleteInterest(data)}
              />
            );
          })}
        </Paper>
        <TextField
          label="Zájmy"
          value={currentInterest}
          onKeyDown={onKeyPress}
          onChange={(e) => setCurrentInterest(e.target.value)}
          fullWidth
        />
        <input
          accept="image/*"
          id="upload-additional-photos"
          type="file"
          multiple
          style={{ display: "none" }}
          onChange={handleUploadAdditionalPhotos}
        />
        <label htmlFor="upload-additional-photos">
          <Button variant="contained" color="primary" component="span">
            Přidat Fotky
          </Button>
        </label>
        <ImageList>
          {additionalPhotos.map((item) => (
            <ImageListItem key={item}>
              <img srcSet={item} src={item} alt={"PIC"} loading="lazy" />
              <ImageListItemBar
                actionIcon={
                  <IconButton onClick={() => handleDeleteImage(item)}>
                    <Close />
                  </IconButton>
                }
              />
            </ImageListItem>
          ))}
        </ImageList>
        <Button variant="contained" color="primary" onClick={handleSaveProfile}>
          Uložit
        </Button>
      </Box>
    </Box>
  );
};

export default EditProfilePage;

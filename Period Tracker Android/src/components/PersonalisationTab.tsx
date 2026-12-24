import React from 'react';
import {
  Alert,
  Linking,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { type AppStyles } from '../styles/makeStyles';
import { type ThemePreference } from '../types';

const USER_MANUAL_URL =
  'https://drive.google.com/file/d/1nv1JcksJB0GfxRdCwhTW-U0pEymEEDQX/view?usp=drive_link';
const TUTORIAL_VIDEO_URL =
  'https://drive.google.com/file/d/1CLpkyuvgP08HHNWniK-ihgc4YFU3LutI/view?usp=drive_link';

async function openResourceLink(url: string, label: string): Promise<void> {
  try {
    await Linking.openURL(url);
  } catch (error) {
    console.error(`Failed to open ${label} link:`, error);
    Alert.alert('Unable to open link', `Could not open the ${label} link.`);
  }
}

type PersonalisationTabProps = {
  nameDraft: string;
  onNameDraftChange: (name: string) => void;
  onSaveName: () => void;
  themePreference: ThemePreference;
  onChooseTheme: (theme: ThemePreference) => void;
  isDark: boolean;
  s: AppStyles;
};

/**
 * Renders the Personalisation tab for display name, theme, and help links.
 */
export function PersonalisationTab({
  nameDraft,
  onNameDraftChange,
  onSaveName,
  themePreference,
  onChooseTheme,
  isDark,
  s,
}: PersonalisationTabProps) {
  return (
    <>
      <Text style={s.greeting}>Personalisation</Text>
      <View style={s.personalisationCard}>
        <Text style={s.personalisationSection}>Your name</Text>
        <Text style={s.appearanceHelp}>
          Add a name for your personal welcome.
        </Text>
        <TextInput
          accessibilityLabel="Your name"
          value={nameDraft}
          onChangeText={onNameDraftChange}
          placeholder="Enter your name"
          placeholderTextColor={isDark ? '#a99591' : '#b4a8a6'}
          maxLength={40}
          returnKeyType="done"
          onSubmitEditing={onSaveName}
          style={s.nameInput}
        />
        <TouchableOpacity style={s.button} onPress={onSaveName}>
          <Text style={s.buttonText}>Save Name</Text>
        </TouchableOpacity>
      </View>

      <View style={s.appearance}>
        <Text style={s.appearanceTitle}>Appearance</Text>
        <Text style={s.appearanceHelp}>
          Choose a theme or follow your device appearance.
        </Text>
        <View style={s.appearanceOptions}>
          {(['system', 'light', 'dark'] as const).map(option => (
            <TouchableOpacity
              key={option}
              accessibilityRole="button"
              accessibilityState={{ selected: themePreference === option }}
              style={[
                s.appearanceOption,
                themePreference === option && s.appearanceSelected,
              ]}
              onPress={() => onChooseTheme(option)}
            >
              <Text
                style={[
                  s.appearanceText,
                  themePreference === option && s.appearanceSelectedText,
                ]}
              >
                {option[0].toUpperCase() + option.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={s.resources}>
        <Text style={s.appearanceTitle}>Help & resources</Text>
        <TouchableOpacity
          accessibilityRole="link"
          style={s.resourceLink}
          onPress={() => openResourceLink(USER_MANUAL_URL, 'user manual')}
        >
          <Text style={s.resourceLinkText}>📖 User Manual</Text>
          <Text style={s.resourceArrow}>{'>'}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="link"
          style={s.resourceLink}
          onPress={() =>
            openResourceLink(TUTORIAL_VIDEO_URL, 'tutorial video')
          }
        >
          <Text style={s.resourceLinkText}>🎥 Tutorial</Text>
          <Text style={s.resourceArrow}>{'>'}</Text>
        </TouchableOpacity>
      </View>
    </>
  );
}

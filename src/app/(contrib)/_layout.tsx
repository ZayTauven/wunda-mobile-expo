import { NativeTabs } from 'expo-router/unstable-native-tabs';

export default function ContribLayout() {
  return (
    <NativeTabs>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Icon sf="magnifyingglass" md="search" />
        <NativeTabs.Trigger.Label>Explorer</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="suivis">
        <NativeTabs.Trigger.Icon sf="bookmark.fill" md="bookmarks" />
        <NativeTabs.Trigger.Label>Suivis</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="activite">
        <NativeTabs.Trigger.Icon sf="bolt.fill" md="bolt" />
        <NativeTabs.Trigger.Label>Activité</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profil">
        <NativeTabs.Trigger.Icon sf="person.fill" md="person" />
        <NativeTabs.Trigger.Label>Profil</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

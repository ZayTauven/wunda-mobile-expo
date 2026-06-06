import { NativeTabs } from "expo-router/unstable-native-tabs";

export default function PorteurLayout() {
  return (
    <NativeTabs>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Icon sf="flag.fill" md="flag" />
        <NativeTabs.Trigger.Label>Mes projets</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="taches">
        <NativeTabs.Trigger.Icon sf="square.stack.fill" md="layers" />
        <NativeTabs.Trigger.Label>Tâches</NativeTabs.Trigger.Label>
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

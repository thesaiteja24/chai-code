import { BaseScreen } from "@/components/ui/base-screen";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";

export default function NewVisitorScreen() {
  return (
    <BaseScreen title="Register visitor" subtitle="Create an approval request for a resident.">
      <TextField label="Visitor name" placeholder="e.g. Rahul Sharma" />
      <TextField label="Phone" placeholder="Optional" keyboardType="phone-pad" />
      <TextField label="Flat" placeholder="Search flat or resident" />
      <TextField label="Purpose" placeholder="Delivery, guest, cab, service staff" />
      <Button label="Send approval request" onPress={() => undefined} />
    </BaseScreen>
  );
}

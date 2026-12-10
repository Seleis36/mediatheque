import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Panel } from "@/shared/ui/Panel";
import { BookForm } from "../components/BookForm";

export default function AdminPage() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  return (
    <Panel title="Administration">
      <Button className="w-fit" onClick={() => setOpen(true)}>
        Nouveau livre
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nouveau livre</DialogTitle>
            <DialogDescription>Ajouter un livre au catalogue.</DialogDescription>
          </DialogHeader>
          <BookForm
            onCreated={(book) => {
              setOpen(false);
              toast.success(`« ${book.title} » a été ajouté au catalogue.`);
              void navigate(`/catalogue/${book.id}`);
            }}
          />
        </DialogContent>
      </Dialog>
    </Panel>
  );
}

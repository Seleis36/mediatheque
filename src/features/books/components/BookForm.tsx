import { zodResolver } from "@hookform/resolvers/zod";
import { useId } from "react";
import { useForm } from "react-hook-form";
import { HttpError } from "@/shared/api/http";
import { Field } from "@/shared/ui/Field";
import { useCreateBook } from "../api/mutations";
import { BookInputSchema, GENRE_LABELS, GENRES, type Book, type BookInput } from "../api/schemas";

export function BookForm({ onCreated }: { onCreated: (book: Book) => void }) {
  const createBook = useCreateBook();
  const genreId = useId();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<BookInput>({
    resolver: zodResolver(BookInputSchema),
    defaultValues: { genre: "roman" },
  });

  async function onSubmit(input: BookInput) {
    try {
      const book = await createBook.mutateAsync(input);
      onCreated(book);
    } catch (error) {
      if (error instanceof HttpError && error.code === "isbn_taken") {
        setError("isbn", { message: "Cet ISBN est déjà au catalogue" });
      } else {
        setError("root", { message: "L'enregistrement a échoué, réessayez." });
      }
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
      <Field label="Titre" {...register("title")} error={errors.title?.message} />
      <Field label="Auteur" {...register("author")} error={errors.author?.message} />
      <Field
        label="ISBN"
        inputMode="numeric"
        {...register("isbn")}
        error={errors.isbn?.message}
      />
      <Field
        label="Année"
        type="number"
        {...register("year", { valueAsNumber: true })}
        error={errors.year?.message}
      />
      <div className="grid gap-1">
        <label htmlFor={genreId}>Genre</label>
        <select
          id={genreId}
          className="rounded border px-2 py-1"
          aria-invalid={errors.genre ? true : undefined}
          aria-describedby={errors.genre ? `${genreId}-error` : undefined}
          {...register("genre")}
        >
          {GENRES.map((genre) => (
            <option key={genre} value={genre}>
              {GENRE_LABELS[genre]}
            </option>
          ))}
        </select>
        {errors.genre && (
          <p id={`${genreId}-error`} className="text-sm text-red-700">
            {errors.genre.message}
          </p>
        )}
      </div>
      {errors.root && (
        <p role="alert" className="text-red-700">
          {errors.root.message}
        </p>
      )}
      <button
        type="submit"
        disabled={isSubmitting}
        className="w-fit rounded border px-3 py-1"
      >
        {isSubmitting ? "Enregistrement…" : "Ajouter le livre"}
      </button>
    </form>
  );
}

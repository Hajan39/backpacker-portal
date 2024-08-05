import Resizer from "react-image-file-resizer";

export const resizeFile = (file: File): Promise<File> =>
  new Promise((resolve) => {
    Resizer.imageFileResizer(
      file,
      300,
      300,
      "JPEG",
      100,
      0,
      (uri) => {
        resolve(uri as File);
      },
      "file"
    );
  });

export const resizeFiles = (files: File[]): Promise<File[]> => {
  const promises: Promise<File>[] = files.map(
    (file) =>
      new Promise((resolve) => {
        Resizer.imageFileResizer(
          file,
          1000,
          1000,
          "JPEG",
          100,
          0,
          (uri) => {
            resolve(uri as File);
          },
          "file"
        );
      })
  );

  return Promise.all(promises);
};

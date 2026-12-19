import {
  BrainCircuit,
  Database,
  Network,
  CodeXml,
  ChartNoAxesColumn,
} from "lucide-react";
const logos: Record<string, string> = {
  "Power BI": "powerbi",
  Excel: "microsoftexcel",
  Python: "python",
  PostgreSQL: "postgresql",
  Git: "git",
  GitHub: "github",
  Streamlit: "streamlit",
  FastAPI: "fastapi",
  Docker: "docker",
  "C++": "cplusplus",
  Flask: "flask",
  "Jupyter Notebook": "jupyter",
  Pandas: "pandas",
  NumPy: "numpy",
  Keras: "keras",
  TensorFlow: "tensorflow",
  MongoDB: "mongodb",
  MySQL: "mysql",
  "Scikit-learn": "scikitlearn",
};
export default function TechnologyMark({ name }: { name: string }) {
  const logo = logos[name];
  if (logo)
    return <img width="22" height="22" src={"/tech/" + logo + ".svg"} alt="" />;
  const Symbol =
    name === "Machine Learning"
      ? BrainCircuit
      : name === "Deep Learning"
        ? Network
        : /SQL|database/i.test(name)
          ? Database
          : /analysis|DAX|ETL|table/i.test(name)
            ? ChartNoAxesColumn
            : CodeXml;
  return <Symbol size={22} aria-hidden />;
}

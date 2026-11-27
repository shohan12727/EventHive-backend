import express, {
  type Application,
  type Request,
  type Response,
} from "express";
import cors from "cors";
import { authRoute } from "./modules/auth/auth.route";
import globalErrorHandler from "./middleware/globalErrorHandler";
import { eventRouter } from "./modules/events/events.route";
import { bookingRouter } from "./modules/bookings/bookings.route";


const app: Application = express();


//middleware
app.use(express.json());
app.use(cors());
app.use(express.urlencoded({ extended: true }));
app.use(express.text());


//routes
app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRouter);
app.use("/api/v1/bookings",bookingRouter);



app.get("/", (req:Request , res:Response) => {
    res.status(200).json({
        success: true,
        message: "This is root.",
        author: "KING"
    })

}) 

//globalErrorHandler middleware
app.use(globalErrorHandler);


export default app;

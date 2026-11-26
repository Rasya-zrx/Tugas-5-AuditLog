import type { Request, Response } from "express";
import { AuthService } from "../services/authService.ts";
import { getValidated } from "../middlewares/validate.ts";
import type { LoginInput, RegisterInput } from "../schemas/authSchema.ts";
import type { AuthUser } from "../services/tokenService.ts";
import { getRequestAuditContext } from "../utils/requestContext.ts";

export class AuthController {
  private authService: AuthService;

  constructor(authService: AuthService = new AuthService()) {
    this.authService = authService;
  }

  register = async (_req: Request, res: Response): Promise<void> => {
    const body = getValidated<RegisterInput>(res, "body");
    const user = await this.authService.register(body);
    res.status(201).json({ status: "success", data: { user } });
  };

  login = async (req: Request, res: Response): Promise<void> => {
    const body = getValidated<LoginInput>(res, "body");
    const reqContext = getRequestAuditContext(req);
    const data = await this.authService.login(body, reqContext);
    res.status(200).json({ status: "success", data });
  };

  logout = async (req: Request, res: Response): Promise<void> => {
    const user = res.locals.authUser as AuthUser;
    const reqContext = getRequestAuditContext(req);
    const data = await this.authService.logout(user, reqContext);
    res.status(200).json({ status: "success", ...data });
  };

  me = (_req: Request, res: Response): void => {
    const user = res.locals.authUser as AuthUser;
    res.status(200).json({ status: "success", data: { user } });
  };
}

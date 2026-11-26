import type { Request, Response } from "express";
import { StallService } from "../services/stallService.ts";
import { getValidated } from "../middlewares/validate.ts";
import { ForbiddenError } from "../errors/ForbiddenError.ts";
import type { AuthUser } from "../services/tokenService.ts";
import type { CreateStallInput, IdParam, StallQuery, UpdateStallInput } from "../schemas/stallSchema.ts";
import { getRequestAuditContext } from "../utils/requestContext.ts";

export class StallController {
  private stallService: StallService;

  constructor(stallService: StallService = new StallService()) {
    this.stallService = stallService;
  }

  getStalls = async (_req: Request, res: Response): Promise<void> => {
    const query = getValidated<StallQuery>(res, "query");
    const { data, total } = await this.stallService.getAllStalls({
      search: query.search, category: query.category, page: query.page, limit: query.limit,
    });
    res.status(200).json({ status: "success", meta: { page: query.page, limit: query.limit, total }, data });
  };

  getStallById = async (_req: Request, res: Response): Promise<void> => {
    const { id } = getValidated<IdParam>(res, "params");
    const stall = await this.stallService.getStallById(id);
    res.status(200).json({ status: "success", data: stall });
  };

  getStallMenus = async (_req: Request, res: Response): Promise<void> => {
    const { id } = getValidated<IdParam>(res, "params");
    const menus = await this.stallService.getStallMenus(id);
    res.status(200).json({ status: "success", data: menus });
  };

  createStall = async (req: Request, res: Response): Promise<void> => {
    const body = getValidated<CreateStallInput>(res, "body");
    const user = res.locals.authUser as AuthUser;
    const reqContext = getRequestAuditContext(req);
    const stall = await this.stallService.createStall(body, user.id, {
      userId: user.id,
      role: user.role,
      ...reqContext,
    });
    res.status(201).json({ status: "success", data: stall });
  };

  updateStall = async (req: Request, res: Response): Promise<void> => {
    const { id } = getValidated<IdParam>(res, "params");
    const body = getValidated<UpdateStallInput>(res, "body");
    const user = res.locals.authUser as AuthUser;
    const reqContext = getRequestAuditContext(req);

    if (user.role === "owner") {
      const existing = await this.stallService.getStallById(id);
      if (existing.ownerId !== user.id) {
        throw new ForbiddenError("Owner hanya boleh mengubah warung miliknya");
      }
    }

    const stall = await this.stallService.updateStall(id, body, {
      userId: user.id,
      role: user.role,
      ...reqContext,
    });
    res.status(200).json({ status: "success", data: stall });
  };

  deleteStall = async (req: Request, res: Response): Promise<void> => {
    const { id } = getValidated<IdParam>(res, "params");
    const user = res.locals.authUser as AuthUser;
    const reqContext = getRequestAuditContext(req);
    const stall = await this.stallService.deleteStall(id, {
      userId: user.id,
      role: user.role,
      ...reqContext,
    });
    res.status(200).json({ status: "success", data: stall });
  };
}

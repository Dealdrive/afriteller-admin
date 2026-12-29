import { useRoutes } from 'react-router-dom';
import routes from './config';

export function AdminAppRoutes() {
  return useRoutes(routes);
}

export default routes;

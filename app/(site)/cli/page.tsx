import { MatrixProduct, matrixMetadata } from '../../_site/matrix/product';
import { Terminal } from './terminal';

export const metadata = matrixMetadata('cli');

export default function CliPage() {
  return (
    <MatrixProduct id="cli">
      <Terminal />
    </MatrixProduct>
  );
}

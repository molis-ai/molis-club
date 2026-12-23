import { MatrixPage, matrixMetadata } from '../../_site/matrix/product';
import { Photo } from '../../_site/matrix/photo';
import '../../_site/matrix/instruments.css';
import { Shelf } from './shelf';
import { Capture } from './capture';

export const metadata = matrixMetadata('drop');

export default function DropPage() {
  return (
    <MatrixPage id="drop">
      <Shelf
        background={
          <Photo
            name="wall-morning"
            sizes="(min-width:1440px) 1320px, 94vw"
            eager
          />
        }
        cover={<Photo name="ex-shore-person" sizes="330px" eager />}
      />
      <Capture picture={<Photo name="team-wind" sizes="290px" />} />
    </MatrixPage>
  );
}

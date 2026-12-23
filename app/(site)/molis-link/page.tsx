import { MatrixPage, matrixMetadata } from '../../_site/matrix/product';
import { Photo } from '../../_site/matrix/photo';
import '../../_site/matrix/instruments.css';
import { Devices } from './devices';
import { Desk, Guest, Scanner } from './moments';

export const metadata = matrixMetadata('link');

export default function LinkPage() {
  return (
    <MatrixPage id="link">
      <Devices
        wallpaper={
          <Photo
            name="work-stage"
            sizes="(max-width: 800px) 90vw, 800px"
            eager
          />
        }
        photos={(['life-shore', 'ex-cyclist', 'ex-balloon'] as const).map(
          (id, i) => (
            <Photo
              key={id}
              name={id}
              sizes="(max-width: 650px) 75vw, 510px"
              eager={i === 0}
            />
          ),
        )}
      />
      <section className="m-pocket-section m-pocket-spread">
        <Scanner
          desk={
            <Photo
              name="enterprise-desk"
              sizes="(max-width: 800px) 95vw, 615px"
            />
          }
        />
        <div className="m-pocket-copy">
          <h2>
            拍下两页纸，
            <br />
            带走一份能搜的 PDF。
          </h2>
          <p>
            手机拍照，拖动四个角校正纸面。Mac
            在本机识别文字，把几页合成一份。存回手机，或直接添进 Mac 上的邮件。
          </p>
        </div>
      </section>
      <section className="m-pocket-section">
        <header className="m-pocket-heading">
          <h2>下次连上，窗口各归其位。</h2>
          <p>
            把打开的窗口存成「工作现场」，连同手机上的缩放和视野一起记住。
            <br />
            在电脑上还能同时连几台 Mac，切回来时，原来的会话还在。
          </p>
        </header>
        <Desk
          walls={[
            <Photo
              key="office"
              name="wall-noon"
              sizes="(max-width: 1080px) 80vw, 842px"
            />,
            <Photo
              key="home"
              name="ex-dawn-field"
              sizes="(max-width: 1080px) 80vw, 842px"
            />,
          ]}
          photo={<Photo name="life-shore" sizes="410px" />}
        />
        <p className="m-pocket-description">
          无需注册。无论近控还是远控，画面、操作和文件都在设备间加密直传。
          <br />
          两种连接各记住一档画质，出门可以省流量，回家用 4K 看细节。
        </p>
      </section>
      <section className="m-pocket-section m-pocket-spread">
        <Guest
          background={
            <Photo name="home-close" sizes="(max-width: 800px) 95vw, 615px" />
          }
        />
        <div className="m-pocket-copy">
          <h2>
            让朋友看一眼，
            <br />
            不用把密码也交出去。
          </h2>
          <p>
            一次性链接默认只让对方看。发出前可以改成允许操作，分别设好链接有效期和接通后的访问时长。
          </p>
          <p>对方打开链接，双方核对四位数。你点头才接通，也随时可以结束。</p>
        </div>
      </section>
    </MatrixPage>
  );
}

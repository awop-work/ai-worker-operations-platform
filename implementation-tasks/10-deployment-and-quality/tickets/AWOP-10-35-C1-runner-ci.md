# AWOP-10-35-C1: Runner CIの重複コンパイルと依存cacheの整理

- 状態：DONE
- 優先度：P0
- 見積もり：2人日（既存成果の確認・cache局所検証を含む）
- 対応要件：AWOP-10-35、利用者指定計画1-D・CI運用ルールの依存取得、型検査、Release Gate、実測
- 対応AC：該当なし（利用者依頼）
- 依存：Runner固定Protocolと既存Node.js24.22.1。公開・署名・Hosted CIはこの局所実装の前提としない

## 目的

通常CIとReleaseの依存準備をクリーンなnpm ciとIntegrity検証付きRunnerローカルcacheへ揃え、通常CIの不要なproduction再型検査を減らす。必要なTest／Native／配布検証・Credential cleanupを保持し、削減した仕事と比較計測の範囲を具体的に示す。

## 改訂理由と既存成果

従来のScopeは通常CIのTypecheck Step除去だけで、Runner CI改善全体へ対応していなかった。利用者の指摘を受け、同じ依存準備の責務を持つ通常／Releaseのcacheも含めた成果へ改訂した。過去のReport・Jev評価・正式受入保留は履歴に残し、今回の成功として読み替えない。

既存変更は通常CIのstandalone Typecheck除去のみ。Node.js更新後の[最終検証](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35-C1/20261022T160000Z-coordinator-node24-final-validation.md)ではUnit945pass＋既存optional1skip、C2 1pass、Integration243pass・0skip、実Native／未署名配布物／DMGの成功を確認済み。製品・Test・Build入力が変わらなければ同じ検証を再実行せず、新たなcache境界を確認する。

## Write Scope

- `runner:.github/workflows/ci.yml`
- `runner:.github/workflows/runner-release.yml`の依存Install/cacheと固定Protocol宣言確認部分のみ

既存のNode更新を含む全差分を保持する。製品Source、Package scripts／lockfile／pin、test compiler／収集、Native／配布コードは対象外。Release起動・environment・Host・署名／公証・Checksum・公開設定は変更しない。

## 対象

- [x] 通常／Releaseのnpm cacheをRunnerのpersistent tool cache内のRunner固有pathへ揃え、cacheをJob毎に削除しない。Actions Cache／Artifactは導入しない。
- [x] npm ci、enabled scripts、固定Protocol公開入口に対応する宣言確認、厳格SSH、always cleanupを保持。node_modulesを再利用しない。既存Buildのproduction検査と別Test emitを保持し、Step順序を変えない。
- [x] cache再利用の実動作と型検査削減分をローカルで確認・計測し、Hosted全体や署名Releaseの未検証を明示する。

## 受け入れ条件

- [x] 通常CIとReleaseは同じRunner固有persistent npm cacheを使い、cache削除をせず、npm ciにより各Jobのnode_modulesをクリーン再生成する。registry tarballのIntegrity・lockfile一致・prepare scripts・固定Protocol成果物確認を維持する。Releaseの旧top-level宣言パス2件を固定Protocolの公開exportに対応する`dist/common/`へ直す。Git依存のSRIをregistry tarballと同等と主張しない。
- [x] 通常CIはstandalone production noEmitだけを除去し、既存production／Native Build、別Test emit、Unit／Integration／専用C2のguard、未署名配布物／DMG検証と順序を維持する。Releaseの安全Gate、鍵の設定とalways cleanupを維持する。
- [x] cacheのcold／warmとIntegrity拒否を、外部接続不要の使い捨てnpm fixtureで実際に確認する。npm ciのlockfile不一致拒否とstale node_modules除去、script実行も確認する。Fixtureの時間は実プロジェクトの短縮率へ換算しない。
- [x] 現在のSource／依存／Nodeが既存の成功検証と対応することを確認し、削減したproduction noEmitのwall／user／system時間を計測する。実差分の独立レビューとdiff checkを確認。Hosted CI全体・実Protocol再Install・署名Releaseの比較は未確認として親へ残し、成功と主張しない。

## 検証の分担

| 親から割り当てた要求 | この確認で照合する対象 | 証拠・終了条件 |
| --- | --- | --- |
| 通常／Releaseの依存取得cacheを再利用 | runner.tool_cache内の同じnpm cache、npm ci、scripts有効、固定Protocol宣言、SSH設定とalways cleanup | 両Workflowの実差分。固定Protocol4d3c33fの64実行ファイル＋package定義の一致。宣言は公開exportsのdist/common/と一致 |
| 無駄なproduction型検査を削減し必要Gateを維持 | 通常CIの独立Typecheckだけを削除。test emit／Unit／C2／Integration／Native／未署名配布物とDMGのStep・順序、Releaseの起動条件・署名・公証・checksum・cleanup | 独立レビューと現Workflow比較。cache・宣言・Typecheckの今回差分を除き既存のNode更新と全入力を保持 |
| clean installとcacheの安全性 | 実npmのcold／warm、lock不一致・破損cache拒否、stale node_modules除去、script実行 | 型検査済みFixtureをCoordinatorが実行済み。追加取得1回、server停止後offline成功、不足lockはEUSAGE、破損cacheはENOTCACHED。Git依存のSRIの証明とはしない |
| 現入力の機能維持と削減量 | Source・Node・402依存と成功結果を突合 | Source ee9e8327…、依存dd115651…を明記算法で再計算。Unit945pass＋既存任意1skip、C2成功、Integration243pass・0skip、Native／実未署名DMG成功、削減Compiler wall5.58／user9.31／system0.37秒。diff check成功 |

この確認は上記実装のEvidence突合だけであり、Write Scopeは空。Source・Workflow・依存・設定を変更しない。署名Releaseの実行、Hostedのcache／CPU／全体時間の比較、実固定Protocolの再Installは親の0／5が担当し、今回の局所成功へ含めない。この分担は親の終了条件を減らさない。

実装後の確認は、[現在Snapshotの実行結果](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35-C1/20261023T024801Z-coordinator-final-current-snapshot.md)と[依存Hashの定義](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35-C1/20261023T030000Z-coordinator-dependency-hash-definition.md)を使う読み取り専用の突合とする。上記4条件の成果は維持する。cache Fixture、削減Compilerの計測、全回帰・Native・未署名DMGの実行者はCoordinatorであり、確認担当Workerへ再実行を要求しない。Workerは現在のSource／依存Hash、差分、guard、実行記録とその限界を確認する。入力が変化した場合は再利用可否を調べる。

新たな製品Testは追加しない。製品・Test・Build入力は変えず、既存の同一入力の回帰結果を再利用する。新しいcache境界は実npmのローカルHTTP tarball fixtureで検証し、warm時はserverを停止しoffline installを使う。Fixture／計測toolは一時領域のTypeScriptで作り、型検査する。秘密情報・生ログはSummaryへ含めない。

通常PRとRelease全体の責務・実Runner負荷比較と必要Hosted最終CIは親の1-D／5へ残る。今回の局所受入だけで1-D／親をDONEにしない。Commit・Push・PR・外部変更操作、依存download、署名／公証は実行しない。

## 2026-10-23の新Evidence

- 型検査済みTypeScriptの局所npm fixtureでcold／warmを確認。tarball取得はcoldの1回のみ。server停止後のoffline再Installでもscriptが実行され、stale node_modulesは削除された。lockfileから必要packageを欠落させるとEUSAGE、cacheを破損させるとofflineでENOTCACHEDを返し、不正なpackageは受理されなかった。実ProtocolのGit prepareやHosted短縮率の証明ではない。
- Runner／Webのinstalled metadataには旧Protocol Commitが残っていたが、固定4d3c33fをローカルの使い捨てコピーで再ビルドし、3 Consumerの実行用64ファイルとpackage.jsonがすべてbyte一致と確認。古いhidden lock記録や余分な旧Sourceは変更しない。
- Releaseの`dist/contracts.d.ts`／`dist/operation-identity.d.ts`は固定4d3c33fの生成物に存在せず、公開exportsは`dist/common/contracts.d.ts`／`dist/common/operation-identity.d.ts`を指す。cacheだけ直してもInstall後のguardで必ず止まるため、この2パスを同じ依存準備の修正へ含める。署名Gateや公開Contractは変えない。

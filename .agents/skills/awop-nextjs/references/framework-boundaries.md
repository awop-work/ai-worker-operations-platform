# Next.jsのFramework境界

## ComponentとData

Server Componentを既定とし、状態・イベント・Effect・Browser APIが必要な範囲をClientにする。ServerからClientへ渡す値は必要なDTOに限定し、Credential、秘密環境値、Server内部Object、不要な個人情報／Repository Dataを渡さない。

WebのServer Componentであることを理由にControl PlaneのDB・認可・Workflowを複製しない。Browser API Clientは既存のsame-origin `/api/*` Contractを使い、BrowserからRunnerへ直接接続しない。

## 公開入力とSession

Server Function／Action／Route Handlerは公開され得る入力境界である。所有するControl Planeの既存Service／Repository経路で入力検証、現在の認証、Role／Capability／Project Scopeと操作に必要なCSRF等を確認する。UIを隠すことを認可としない。

既存のAPI・stream・file responseのContractに従い、同じ操作のAction／Handlerを重複させない。Webへ新たなDB mutation経路を作らず、Control Planeの認可を再利用する。新しい境界を選ぶ必要がある場合は要件と所有者を先に確定する。

## 鮮度と公開構成

Claim、Lease、Heartbeat、Task、Execution、Gate等の実行状態は、仕様で鮮度と無効化が定められていなければcacheしない。認証済みであることや過去の認可結果を、現在の権限確認の代わりにしない。

公開構成はVPS上のself-hosted Next.jsとCaddy。開発用rewriteとProduction routingを区別し、所有RepositoryのREADMEを確認する。Vercel専用cache／storage／analytics／WAF／Fluid Compute等を暗黙に追加しない。

## 検証

対象Test、所有先のTypecheck／Lintを変更に合わせて使う。Routing、Build、Server／Client境界を変えたら該当Buildを確認する。共有Contract変更は影響するConsumerも確認し、旧monorepoのCommand名を流用しない。

公開入力の変更では未認証・Project不一致・権限失効・不正入力など、対象操作の拒否条件を確認する。未実行の環境・Build・Integrationは理由と範囲を残す。

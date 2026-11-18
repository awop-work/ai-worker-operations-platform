# runner-device-auth-outcome-review-20261104 実行Summary

- Task: runner-device-auth-outcome-review-20261104
- Worker: slot-1
- Attempt: 1537769e-3234-4a20-99c8-62eaa8d36ffd
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-04T15:04:16.440Z

## 実行結果

認証結果、Setup・Availabilityのトランザクション、ルート、報告されたテスト入力を読み取り専用で確認した。モジュール分離時の401欠落と、Availabilityの一般エラーによるステータス偽装を確認した。グローバルR30の完了は判定していない。

## 変更Path

- なし

## 検証

- 読み取り専用のソース・git diff・git show・指定要件・テスト入力確認: 実施。契約に従いテスト、DB、ネットワーク接続は実行していない。

## Findings

- 報告（未検証）: [P1] Availabilityの認証拒否をモジュール固有のErrorに戻さない — src/control-server/runner-transport/runner-availability.ts:194。AUTHENTICATION_FAILEDを受けた後、同モジュールが生成したErrorをルートのisRunnerAuthenticationErrorで判定している。ルートとAvailabilityが別インスタンスのrunner-authenticationを読み込むとWeakSetが共有されず、実際の認証拒否が401ではなく503になる。Setupと同様、トランザクション外へ明示的な結果を渡すなど、モジュール固有のError識別に依存しない扱いが必要。
- 報告（未検証）: [P2] Availabilityの依存先エラーをメッセージだけで業務拒否と判定しない — src/control-server/runner-transport/runner-availability.ts:21。認証後のDBや認可などの依存先がError('RUNNER_AVAILABILITY_403')等を投げると、ルートは障害を403/404/409として返す。検証器が投げた一般エラーだけは185–193行で包まれているが、それ以外の依存先は保護されない。認証・業務拒否を発生元の明示的な結果として区別し、想定外のErrorは503にする必要がある。既存の一時的なError方式の解消はこのスライスの残作業である。
- 報告（未検証）: 確認した事実: runner-authentication.ts:465–480、492–520、1126–1139では、Runnerフェンス、credential照合と期限確認、credentialフェンス、Owner確認の順序は旧実装と同じ。形式不正・不一致・失効・期限切れは拒否、credential行の不正、DB読取・時計・HMAC障害は例外となる。照合対象がない場合も時計確認を先に行う既存の優先順位は維持されている。
- 報告（未検証）: テストの限界: tests/unit/runner-repository-setup.test.ts:152–162の別モジュールケースは実verifierを呼ぶが、形式不正のcredentialで早期終了し、HTTPステータス、HMAC照合、Availabilityを通らない。tests/unit/runner-self-revocation.test.ts:45–58は実verifierで成功・不一致・失効を確認する一方、$queryRawのfakeはRunner用とcredential用の両SQLに同じ行を返し、SQL条件や実ロックを検証しない。Availabilityの401テストは同一モジュール内のfake verifierを使う。
- 報告（未検証）: 未検証: 実DBでのrollback、credential失効・Runner削除との競合、両consumerを別モジュールとして組み合わせた401、期限・不正行・時計・HMAC・DB障害の網羅的なHTTPステータス。Setupのrollback Symbolと認証のlegacy Error familyも残っている。

## Follow-up

- Availabilityの認証拒否と業務拒否をモジュール境界で安全に伝え、実verifierを使った別モジュールのHTTPテストと依存先エラーの否定テストを追加する。
- 親タスクで一時的なSymbol／legacy Errorを除去し、専用テストDBでrollbackと競合を最終確認する。

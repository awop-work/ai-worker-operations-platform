# web-personal-runner-simple-error-review-20261102 実行Summary

- Task: web-personal-runner-simple-error-review-20261102
- Worker: slot-1
- Attempt: a908cd21-73e8-4b17-8940-ff3bb642bcbd
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-02T09:40:35.820Z

## 実行結果

候補にはエラーの発生元を区別できなくなる回帰と、既存の注入 API が返す tagged error を解釈できなくなる回帰があります。HTTP ステータスの対応、Pairing Code の検証、競合時に mutation を再送しない処理は、比較した範囲では維持されています。

## 変更Path

- なし

## 検証

- baseline.json の SHA-256 と現行 7 ファイルの照合、および候補との差分確認: 全 7 ファイルの現行ハッシュが baseline.json と一致。読み取り専用で比較した。
- テスト実行: 未実行。依頼は読み取り専用レビューであり、候補の動作は静的に確認した。

## Findings

- 報告（未検証）: [P1] メッセージ衝突で別の障害を競合や認証エラーと誤認する。候補の web/src/app/current-user/current-user-api.ts:48、108-121、430-446、668-684 は任意の native Error の message を業務コードとして受け入れる。例えば注入 client が実際には通信障害として new Error("CONFLICT") を投げても、現行実装は UNAVAILABLE に正規化するが、候補は CONFLICT として扱う。候補の web/src/app/current-user/RunnerAvailabilityControl.tsx:194-206 は mutation 後に競合用の再取得と表示を行い、NOT_FOUND や ACCESS_DENIED の衝突では表示状態を破棄する。Pairing や settings でも同様に無関係な例外が認証・CSRF・scope 障害へ化け、誤った復旧案内になる。発生元を識別できるエラー表現を維持し、client からの同名の通常 Error が UNAVAILABLE となるテストと、競合以外で競合再取得が走らないテストが必要。
- 報告（未検証）: [P1] 注入 API が現行の tagged error を返す場合、候補 UI は正しい失敗を認識できない。現行の src/app/tagged-error.ts:10-23 のエラーは Error インスタンスではないが、候補の getRunnerErrorCode は instanceof Error を必須とし、既存の create/is 関数も削除する。例えば現行契約の RunnerAvailabilityError(CONFLICT) を返す注入 API では、候補の RunnerAvailabilityControl.tsx:194-207 が競合時の状態破棄と再取得を行わず、古い availability と version を残して再操作を許す。認証・削除・Pairing・settings も個別の復旧表示を失う。候補のテストは注入例外を一斉に new Error に置換しており、この互換性の変化を検出しない。既存注入 consumer の移行方針を明示し、実際の契約に従った競合・認証・CSRF・削除エラーの統合テストが必要。
- 報告（未検証）: 観察: availability の 401/403/404/410/409 と 400/422 の変換、削除・Pairing の既存ステータス変換、CSRF token 不在時の送信抑止、Pairing Code の形式と HTTPS origin 検証は候補差分で維持されている。候補の RunnerAvailabilityControl.tsx:79-103、182-210 では初回 read の限定再試行、generation による stale 応答抑止、実際の CONFLICT 後の read のみの再取得が残る。これらは実行検証していない。
- 報告（未検証）: 追加テスト提案: 401/403/404/409/410 と invalid response の各操作別分類、CSRF 不在時の呼出し回数ゼロ、Pairing Code の不正値、競合時の mutation 1 回と read 失敗時の安全な状態、古い応答の無視に加え、異なる操作由来の同名エラーと未知の native Error を各注入境界で検証する。

## Follow-up

- なし

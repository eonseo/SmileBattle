package ssafy.E207.domain.user.dto.response;

import java.util.List;
import java.util.UUID;

public record MyInfoResponse(
        UUID id,
        String nickname,
        String profileImageUrl,
        int totalGames,
        int totalWins,
        int totalDraws,
        int totalLosses,
        int currentWinStreak,
        int maxWinStreak,
        List<String> recentResults
) {
}

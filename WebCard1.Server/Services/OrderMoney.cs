using WebCard1.Server.Models;

namespace WebCard1.Server.Services;

public static class OrderMoney
{
    // المبلغ اللي لازم يدفعه الزبون بعملته (الطلبات القديمة قبل العملات = بالدينار)
    public static decimal Amount(Invitation inv) =>
        inv.InvitationAmountInCurrency > 0 ? inv.InvitationAmountInCurrency : inv.InvitationTotalPrice;
}

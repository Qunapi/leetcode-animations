export const source = `public class Solution {
    public double FindMedianSortedArrays(int[] nums1, int[] nums2) {
        if (nums1.Length > nums2.Length)
            (nums1, nums2) = (nums2, nums1);

        var m = nums1.Length;
        var n = nums2.Length;
        var minPartA = 0;
        var maxPartA = m;

        while (true) {
            var partA = (minPartA + maxPartA) / 2;
            var partB = (m + n + 1) / 2 - partA;

            var leftA = partA == 0 ? int.MinValue : nums1[partA - 1];
            var rightA = partA == m ? int.MaxValue : nums1[partA];
            var leftB = partB == 0 ? int.MinValue : nums2[partB - 1];
            var rightB = partB == n ? int.MaxValue : nums2[partB];

            if (leftA <= rightB && leftB <= rightA) {
                if ((m + n) % 2 == 0)
                    return (Math.Max(leftA, leftB) + Math.Min(rightA, rightB)) / 2.0;
                return Math.Max(leftA, leftB);
            }

            if (leftA > rightB) {
                maxPartA = partA - 1;
            } else
                minPartA = partA + 1;
        }

        return -1;
    }
}`;
